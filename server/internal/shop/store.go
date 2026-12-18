package shop

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"go.mongodb.org/mongo-driver/v2/bson"
	"go.mongodb.org/mongo-driver/v2/mongo"
	"go.mongodb.org/mongo-driver/v2/mongo/options"
)

type Store struct {
	DB     *mongo.Database
	Client *mongo.Client
}

func ID() string {
	b := make([]byte, 16)
	if _, err := rand.Read(b); err != nil {
		panic(err)
	}
	return hex.EncodeToString(b)
}
func Hash(s string) string { h := sha256.Sum256([]byte(s)); return hex.EncodeToString(h[:]) }
func NewStore(ctx context.Context, uri, db string) (*Store, error) {
	client, err := mongo.Connect(options.Client().ApplyURI(uri).SetServerSelectionTimeout(5 * time.Second))
	if err != nil {
		return nil, err
	}
	if err = client.Ping(ctx, nil); err != nil {
		return nil, err
	}
	s := &Store{DB: client.Database(db), Client: client}
	indexes := map[string][]mongo.IndexModel{
		"products": {{Keys: bson.D{{Key: "slug", Value: 1}}, Options: options.Index().SetUnique(true)}, {Keys: bson.D{{Key: "sku", Value: 1}}, Options: options.Index().SetUnique(true)}},
		"orders":   {{Keys: bson.D{{Key: "idempotencyKey", Value: 1}}, Options: options.Index().SetUnique(true)}, {Keys: bson.D{{Key: "createdAt", Value: -1}}}},
		"sessions": {{Keys: bson.D{{Key: "expiresAt", Value: 1}}, Options: options.Index().SetExpireAfterSeconds(0)}},
		"audit":    {{Keys: bson.D{{Key: "at", Value: -1}}}},
	}
	for c, i := range indexes {
		if _, err = s.DB.Collection(c).Indexes().CreateMany(ctx, i); err != nil {
			return nil, err
		}
	}
	return s, nil
}
func (s *Store) Products(ctx context.Context, admin bool) ([]Product, error) {
	filter := bson.M{}
	if !admin {
		filter["live"] = bson.M{"$ne": nil}
		filter["status"] = bson.M{"$ne": "archived"}
	}
	cur, err := s.DB.Collection("products").Find(ctx, filter, options.Find().SetSort(bson.D{{Key: "updatedAt", Value: -1}}).SetLimit(500))
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)
	out := []Product{}
	if err = cur.All(ctx, &out); err != nil {
		return nil, err
	}
	if !admin {
		for i := range out {
			out[i].ProductData = *out[i].Live
			out[i].Status = "published"
			out[i].Live = nil
		}
	}
	return out, nil
}
func (s *Store) SaveProduct(ctx context.Context, id string, in ProductInput) (Product, error) {
	in.Name = strings.TrimSpace(in.Name)
	in.Description = strings.TrimSpace(in.Description)
	in.Warning = strings.TrimSpace(in.Warning)
	in.Materials = strings.TrimSpace(in.Materials)
	clean := func(list []string) []string {
		out := []string{}
		for _, value := range list {
			if value = strings.TrimSpace(value); value != "" {
				out = append(out, value)
			}
		}
		return out
	}
	in.Skills = clean(in.Skills)
	in.Contents = clean(in.Contents)
	in.Steps = clean(in.Steps)
	if err := ValidateProduct(in, false); err != nil {
		return Product{}, err
	}
	if id == "" {
		p := Product{ID: ID(), ProductData: in.ProductData, Stock: in.Stock, Status: "draft", Revision: 1, UpdatedAt: time.Now().UTC()}
		_, err := s.DB.Collection("products").InsertOne(ctx, p)
		return p, err
	}
	session, err := s.Client.StartSession()
	if err != nil {
		return Product{}, err
	}
	defer session.EndSession(ctx)
	var out Product
	_, err = session.WithTransaction(ctx, func(tx context.Context) (any, error) {
		var old Product
		if err := s.DB.Collection("products").FindOne(tx, bson.M{"_id": id, "revision": in.Revision}).Decode(&old); err != nil {
			return nil, ErrConflict
		}
		if old.Live != nil && (in.Slug != old.Live.Slug || in.SKU != old.Live.SKU) {
			return nil, invalid("URL and SKU cannot change after first publication; create a new listing instead")
		}
		out = old
		out.ProductData = in.ProductData
		out.Stock = in.Stock
		out.Revision++
		out.UpdatedAt = time.Now().UTC()
		out.Status = "draft"
		if old.Status == "archived" {
			out.Status = "archived"
		}
		res, err := s.DB.Collection("products").ReplaceOne(tx, bson.M{"_id": id, "revision": in.Revision}, out)
		if err != nil {
			return nil, err
		}
		if res.ModifiedCount != 1 {
			return nil, ErrConflict
		}
		if in.Stock != old.Stock {
			_, err = s.DB.Collection("stock_movements").InsertOne(tx, bson.M{"productId": id, "delta": in.Stock - old.Stock, "reason": "staff adjustment", "at": time.Now().UTC()})
			if err != nil {
				return nil, err
			}
		}
		return nil, nil
	})
	return out, err
}
func (s *Store) Publish(ctx context.Context, id string, revision int, action string) (Product, error) {
	var p Product
	if err := s.DB.Collection("products").FindOne(ctx, bson.M{"_id": id, "revision": revision}).Decode(&p); err != nil {
		return p, ErrConflict
	}
	switch action {
	case "publish":
		if err := ValidateProduct(ProductInput{ProductData: p.ProductData, Stock: p.Stock}, true); err != nil {
			return p, err
		}
		live := p.ProductData
		p.Live = &live
		p.Status = "published"
	case "archive":
		p.Status = "archived"
	case "review":
		if p.Status == "archived" {
			return p, invalid("publish this archived listing explicitly to restore it")
		}
		p.Status = "in_review"
	default:
		return p, invalid("unknown action")
	}
	p.Revision++
	p.UpdatedAt = time.Now().UTC()
	res, err := s.DB.Collection("products").ReplaceOne(ctx, bson.M{"_id": id, "revision": revision}, p)
	if err == nil && res.ModifiedCount != 1 {
		err = ErrConflict
	}
	return p, err
}
func (s *Store) CreateOrder(ctx context.Context, in CheckoutInput, key, token string) (Order, error) {
	var out Order
	if err := ValidateCheckout(in); err != nil {
		return out, err
	}
	raw, _ := json.Marshal(in)
	requestHash := Hash(string(raw))
	var existing Order
	if err := s.DB.Collection("orders").FindOne(ctx, bson.M{"idempotencyKey": key}).Decode(&existing); err == nil {
		if existing.RequestHash != requestHash || existing.TokenHash != Hash(token) {
			return out, ErrConflict
		}
		return existing, nil
	}
	session, err := s.Client.StartSession()
	if err != nil {
		return out, err
	}
	defer session.EndSession(ctx)
	orderID := ID()
	now := time.Now().UTC()
	_, err = session.WithTransaction(ctx, func(tx context.Context) (any, error) {
		out = Order{ID: orderID, Number: "TB-" + strings.ToUpper(orderID[:8]), Customer: in.Customer, Lines: []OrderLine{}, Currency: "INR", Status: "placed", PaymentStatus: "demo", Demo: true, CreatedAt: now, Timeline: []TimelineEvent{{Status: "placed", At: now}}, TokenHash: Hash(token), IdempotencyKey: key, RequestHash: requestHash, GiftMessage: in.GiftMessage}
		for _, line := range in.Lines {
			var p Product
			err := s.DB.Collection("products").FindOne(tx, bson.M{"_id": line.ProductID, "status": bson.M{"$ne": "archived"}, "live": bson.M{"$ne": nil}, "stock": bson.M{"$gte": line.Quantity}}).Decode(&p)
			if err != nil {
				return nil, ErrStock
			}
			price := p.Live.Price
			out.Subtotal += price * int64(line.Quantity)
			out.Lines = append(out.Lines, OrderLine{ProductID: p.ID, Name: p.Live.Name, SKU: p.Live.SKU, Image: p.Live.Image, Price: price, Quantity: line.Quantity})
			res, err := s.DB.Collection("products").UpdateOne(tx, bson.M{"_id": p.ID, "stock": bson.M{"$gte": line.Quantity}}, bson.M{"$inc": bson.M{"stock": -line.Quantity, "revision": 1}})
			if err != nil {
				return nil, err
			}
			if res.ModifiedCount != 1 {
				return nil, ErrStock
			}
			if _, err = s.DB.Collection("stock_movements").InsertOne(tx, bson.M{"productId": p.ID, "orderId": orderID, "delta": -line.Quantity, "reason": "demo order", "at": now}); err != nil {
				return nil, err
			}
		}
		out.Shipping = Shipping(out.Subtotal)
		out.GiftFee = GiftFee(in.GiftWrap)
		out.Total = out.Subtotal + out.Shipping + out.GiftFee
		if out.Total != in.ExpectedTotal {
			return nil, invalid("the price changed; refresh your bag and review the updated total")
		}
		_, err := s.DB.Collection("orders").InsertOne(tx, out)
		return nil, err
	})
	if mongo.IsDuplicateKeyError(err) {
		if e := s.DB.Collection("orders").FindOne(ctx, bson.M{"idempotencyKey": key}).Decode(&existing); e == nil && existing.RequestHash == requestHash && existing.TokenHash == Hash(token) {
			return existing, nil
		}
		return Order{}, ErrConflict
	}
	return out, err
}
func (s *Store) Orders(ctx context.Context) ([]Order, error) {
	c, err := s.DB.Collection("orders").Find(ctx, bson.M{}, options.Find().SetSort(bson.D{{Key: "createdAt", Value: -1}}).SetLimit(200))
	if err != nil {
		return nil, err
	}
	defer c.Close(ctx)
	out := []Order{}
	err = c.All(ctx, &out)
	return out, err
}
func (s *Store) Order(ctx context.Context, id, token string) (Order, error) {
	var o Order
	err := s.DB.Collection("orders").FindOne(ctx, bson.M{"_id": id, "tokenHash": Hash(token)}).Decode(&o)
	return o, err
}
func (s *Store) UpdateOrder(ctx context.Context, id, status, tracking string) (Order, error) {
	var out Order
	session, err := s.Client.StartSession()
	if err != nil {
		return out, err
	}
	defer session.EndSession(ctx)
	_, err = session.WithTransaction(ctx, func(tx context.Context) (any, error) {
		if err := s.DB.Collection("orders").FindOne(tx, bson.M{"_id": id}).Decode(&out); err != nil {
			return nil, ErrNotFound
		}
		if !CanTransition(out.Status, status) {
			return nil, invalid("that order status change is not allowed")
		}
		if status == "shipped" && (len(tracking) < 3 || len(tracking) > 100) {
			return nil, invalid("add a tracking reference before dispatch")
		}
		if status == "cancelled" {
			for _, l := range out.Lines {
				if _, err := s.DB.Collection("products").UpdateOne(tx, bson.M{"_id": l.ProductID}, bson.M{"$inc": bson.M{"stock": l.Quantity, "revision": 1}}); err != nil {
					return nil, err
				}
				if _, err := s.DB.Collection("stock_movements").InsertOne(tx, bson.M{"productId": l.ProductID, "orderId": id, "delta": l.Quantity, "reason": "cancelled demo order", "at": time.Now().UTC()}); err != nil {
					return nil, err
				}
			}
		}
		// Refunds do not automatically restock physical goods; inspection is a separate operation.
		if status == "cancelled" || status == "refunded" {
			out.PaymentStatus = "demo_reversed"
		}
		old := out.Status
		out.Status = status
		out.Tracking = tracking
		out.Timeline = append(out.Timeline, TimelineEvent{Status: status, At: time.Now().UTC()})
		res, err := s.DB.Collection("orders").ReplaceOne(tx, bson.M{"_id": id, "status": old}, out)
		if err != nil {
			return nil, err
		}
		if res.ModifiedCount != 1 {
			return nil, ErrConflict
		}
		return nil, nil
	})
	return out, err
}
func (s *Store) Audit(ctx context.Context, actor, action, id string) error {
	_, err := s.DB.Collection("audit").InsertOne(ctx, bson.M{"actor": actor, "action": action, "entityId": id, "at": time.Now().UTC()})
	return err
}
func (s *Store) Seed(ctx context.Context, products []ProductData) error {
	for i, p := range products {
		live := p
		doc := Product{ID: fmt.Sprintf("seed-%02d", i+1), ProductData: p, Stock: 24 + i*3, Status: "published", Live: &live, Revision: 1, UpdatedAt: time.Now().UTC().Add(-time.Duration(i) * time.Minute)}
		if _, err := s.DB.Collection("products").UpdateOne(ctx, bson.M{"_id": doc.ID}, bson.M{"$setOnInsert": doc}, options.UpdateOne().SetUpsert(true)); err != nil {
			return err
		}
	}
	return nil
}
