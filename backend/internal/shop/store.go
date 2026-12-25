package shop

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"embed"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"sort"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

//go:embed migrations/*.sql
var migrations embed.FS

type Store struct{ DB *pgxpool.Pool }

func ID() string {
	b := make([]byte, 16)
	if _, err := rand.Read(b); err != nil {
		panic(err)
	}
	return hex.EncodeToString(b)
}
func Hash(s string) string { h := sha256.Sum256([]byte(s)); return hex.EncodeToString(h[:]) }
func duplicateKey(err error) bool {
	var e *pgconn.PgError
	return errors.As(err, &e) && e.Code == "23505"
}

func NewStore(ctx context.Context, uri string) (*Store, error) {
	cfg, err := pgxpool.ParseConfig(uri)
	if err != nil {
		return nil, err
	}
	cfg.MaxConns = 10
	cfg.ConnConfig.ConnectTimeout = 5 * time.Second
	db, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		return nil, err
	}
	s := &Store{DB: db}
	if err = db.Ping(ctx); err == nil {
		err = s.migrate(ctx)
	}
	if err != nil {
		db.Close()
		return nil, err
	}
	return s, nil
}
func (s *Store) Close() { s.DB.Close() }
func (s *Store) transaction(ctx context.Context, fn func(pgx.Tx) error) error {
	tx, err := s.DB.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(context.Background())
	if err = fn(tx); err != nil {
		return err
	}
	return tx.Commit(ctx)
}
func (s *Store) migrate(ctx context.Context) error {
	return s.transaction(ctx, func(tx pgx.Tx) error {
		// Serialize startup migrations across API replicas. DDL and version are atomic.
		if _, err := tx.Exec(ctx, "SELECT pg_advisory_xact_lock(824721903)"); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, "CREATE TABLE IF NOT EXISTS schema_migrations (version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())"); err != nil {
			return err
		}
		files, err := migrations.ReadDir("migrations")
		if err != nil {
			return err
		}
		for _, file := range files {
			var exists bool
			if err = tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM schema_migrations WHERE version=$1)", file.Name()).Scan(&exists); err != nil {
				return err
			}
			if exists {
				continue
			}
			sql, err := migrations.ReadFile("migrations/" + file.Name())
			if err != nil {
				return err
			}
			if _, err = tx.Exec(ctx, string(sql)); err != nil {
				return err
			}
			if _, err = tx.Exec(ctx, "INSERT INTO schema_migrations(version) VALUES($1)", file.Name()); err != nil {
				return err
			}
		}
		return nil
	})
}

const productColumns = "id, data, live, stock, status, revision, updated_at"

func scanProduct(row pgx.Row) (Product, error) {
	var p Product
	err := row.Scan(&p.ID, &p.ProductData, &p.Live, &p.Stock, &p.Status, &p.Revision, &p.UpdatedAt)
	return p, err
}
func insertProduct(ctx context.Context, tx pgx.Tx, p Product, seed bool) error {
	query := "INSERT INTO products(id,data,live,stock,status,revision,updated_at) VALUES($1,$2,$3,$4,$5,$6,$7)"
	if seed {
		query += " ON CONFLICT(id) DO NOTHING"
	}
	_, err := tx.Exec(ctx, query, p.ID, p.ProductData, p.Live, p.Stock, p.Status, p.Revision, p.UpdatedAt)
	return err
}
func updateProduct(ctx context.Context, tx pgx.Tx, p Product) error {
	_, err := tx.Exec(ctx, "UPDATE products SET data=$2, live=$3, stock=$4, status=$5, revision=$6, updated_at=$7 WHERE id=$1", p.ID, p.ProductData, p.Live, p.Stock, p.Status, p.Revision, p.UpdatedAt)
	return err
}
func (s *Store) Products(ctx context.Context, admin bool) ([]Product, error) {
	q := "SELECT " + productColumns + " FROM products"
	if !admin {
		q += " WHERE live IS NOT NULL AND status <> 'archived'"
	}
	q += " ORDER BY updated_at DESC, id LIMIT 500"
	rows, err := s.DB.Query(ctx, q)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Product{}
	for rows.Next() {
		p, err := scanProduct(rows)
		if err != nil {
			return nil, err
		}
		if !admin {
			p.ProductData = *p.Live
			p.Live = nil
			p.Status = "published"
		}
		out = append(out, p)
	}
	return out, rows.Err()
}
func (s *Store) SaveProduct(ctx context.Context, id string, in ProductInput) (Product, error) {
	in.Name = strings.TrimSpace(in.Name)
	in.Description = strings.TrimSpace(in.Description)
	in.Warning = strings.TrimSpace(in.Warning)
	in.Materials = strings.TrimSpace(in.Materials)
	clean := func(list []string) []string {
		out := []string{}
		for _, v := range list {
			if v = strings.TrimSpace(v); v != "" {
				out = append(out, v)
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
	var out Product
	err := s.transaction(ctx, func(tx pgx.Tx) error {
		if id == "" {
			out = Product{ID: ID(), ProductData: in.ProductData, Stock: in.Stock, Status: "draft", Revision: 1, UpdatedAt: time.Now().UTC()}
			return insertProduct(ctx, tx, out, false)
		}
		old, err := scanProduct(tx.QueryRow(ctx, "SELECT "+productColumns+" FROM products WHERE id=$1 FOR UPDATE", id))
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrConflict
		}
		if err != nil {
			return err
		}
		if old.Revision != in.Revision {
			return ErrConflict
		}
		if old.Live != nil && (in.Slug != old.Live.Slug || in.SKU != old.Live.SKU) {
			return invalid("URL and SKU cannot change after first publication; create a new listing instead")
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
		if err = updateProduct(ctx, tx, out); err != nil {
			return err
		}
		if in.Stock != old.Stock {
			return stockMovement(ctx, tx, id, "", in.Stock-old.Stock, "staff adjustment")
		}
		return nil
	})
	return out, err
}
func (s *Store) Publish(ctx context.Context, id string, revision int, action string) (Product, error) {
	var p Product
	err := s.transaction(ctx, func(tx pgx.Tx) error {
		var err error
		p, err = scanProduct(tx.QueryRow(ctx, "SELECT "+productColumns+" FROM products WHERE id=$1 FOR UPDATE", id))
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrConflict
		}
		if err != nil {
			return err
		}
		if p.Revision != revision {
			return ErrConflict
		}
		switch action {
		case "publish":
			if err = ValidateProduct(ProductInput{ProductData: p.ProductData, Stock: p.Stock}, true); err != nil {
				return err
			}
			live := p.ProductData
			p.Live = &live
			p.Status = "published"
		case "archive":
			p.Status = "archived"
		case "review":
			if p.Status == "archived" {
				return invalid("publish this archived listing explicitly to restore it")
			}
			p.Status = "in_review"
		default:
			return invalid("unknown action")
		}
		p.Revision++
		p.UpdatedAt = time.Now().UTC()
		return updateProduct(ctx, tx, p)
	})
	return p, err
}
func stockMovement(ctx context.Context, tx pgx.Tx, productID, orderID string, delta int, reason string) error {
	_, err := tx.Exec(ctx, "INSERT INTO stock_movements(id,product_id,order_id,delta,reason,at) VALUES($1,$2,NULLIF($3,''),$4,$5,$6)", ID(), productID, orderID, delta, reason, time.Now().UTC())
	return err
}

const orderColumns = "data, token_hash, idempotency_key, request_hash"

func scanOrder(row pgx.Row) (Order, error) {
	var o Order
	var raw []byte
	err := row.Scan(&raw, &o.TokenHash, &o.IdempotencyKey, &o.RequestHash)
	if err != nil {
		return o, err
	}
	err = json.Unmarshal(raw, &o)
	return o, err
}
func insertOrder(ctx context.Context, tx pgx.Tx, o Order) error {
	_, err := tx.Exec(ctx, "INSERT INTO orders(id,data,token_hash,idempotency_key,request_hash,created_at) VALUES($1,$2,$3,$4,$5,$6)", o.ID, o, o.TokenHash, o.IdempotencyKey, o.RequestHash, o.CreatedAt)
	return err
}
func (s *Store) CreateOrder(ctx context.Context, in CheckoutInput, key, token string) (Order, error) {
	var out Order
	if err := ValidateCheckout(in); err != nil {
		return out, err
	}
	raw, _ := json.Marshal(in)
	requestHash := Hash(string(raw))
	err := s.transaction(ctx, func(tx pgx.Tx) error {
		// Same-key retries wait before reading inventory, including a last-unit order.
		if _, err := tx.Exec(ctx, "SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", key); err != nil {
			return err
		}
		existing, err := scanOrder(tx.QueryRow(ctx, "SELECT "+orderColumns+" FROM orders WHERE idempotency_key=$1", key))
		if err == nil {
			if existing.RequestHash != requestHash || existing.TokenHash != Hash(token) {
				return ErrConflict
			}
			out = existing
			return nil
		}
		if !errors.Is(err, pgx.ErrNoRows) {
			return err
		}
		now := time.Now().UTC()
		orderID := ID()
		out = Order{ID: orderID, Number: "TB-" + strings.ToUpper(orderID[:8]), Customer: in.Customer, Lines: []OrderLine{}, Currency: "INR", Status: "placed", PaymentStatus: "demo", Demo: true, CreatedAt: now, Timeline: []TimelineEvent{{Status: "placed", At: now}}, TokenHash: Hash(token), IdempotencyKey: key, RequestHash: requestHash, GiftMessage: in.GiftMessage}
		// Stable lock ordering prevents carts with opposite line orders from deadlocking.
		lines := append([]CartLine(nil), in.Lines...)
		sort.Slice(lines, func(i, j int) bool { return lines[i].ProductID < lines[j].ProductID })
		products := map[string]Product{}
		for _, line := range lines {
			p, err := scanProduct(tx.QueryRow(ctx, "SELECT "+productColumns+" FROM products WHERE id=$1 FOR UPDATE", line.ProductID))
			if errors.Is(err, pgx.ErrNoRows) {
				return ErrStock
			}
			if err != nil {
				return err
			}
			if p.Live == nil || p.Status == "archived" || p.Stock < line.Quantity {
				return ErrStock
			}
			products[p.ID] = p
			if _, err = tx.Exec(ctx, "UPDATE products SET stock=stock-$2, revision=revision+1 WHERE id=$1", p.ID, line.Quantity); err != nil {
				return err
			}
			if err = stockMovement(ctx, tx, p.ID, orderID, -line.Quantity, "demo order"); err != nil {
				return err
			}
		}
		for _, line := range in.Lines {
			p := products[line.ProductID]
			price := p.Live.Price
			out.Subtotal += price * int64(line.Quantity)
			out.Lines = append(out.Lines, OrderLine{ProductID: p.ID, Name: p.Live.Name, SKU: p.Live.SKU, Image: p.Live.Image, Price: price, Quantity: line.Quantity})
		}
		out.Shipping = Shipping(out.Subtotal)
		out.GiftFee = GiftFee(in.GiftWrap)
		out.Total = out.Subtotal + out.Shipping + out.GiftFee
		if out.Total != in.ExpectedTotal {
			return invalid("the price changed; refresh your bag and review the updated total")
		}
		return insertOrder(ctx, tx, out)
	})
	return out, err
}
func (s *Store) Orders(ctx context.Context) ([]Order, error) {
	rows, err := s.DB.Query(ctx, "SELECT "+orderColumns+" FROM orders ORDER BY created_at DESC,id LIMIT 200")
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Order{}
	for rows.Next() {
		o, err := scanOrder(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, o)
	}
	return out, rows.Err()
}
func (s *Store) Order(ctx context.Context, id, token string) (Order, error) {
	return scanOrder(s.DB.QueryRow(ctx, "SELECT "+orderColumns+" FROM orders WHERE id=$1 AND token_hash=$2", id, Hash(token)))
}
func (s *Store) UpdateOrder(ctx context.Context, id, status, tracking string) (Order, error) {
	var out Order
	err := s.transaction(ctx, func(tx pgx.Tx) error {
		var err error
		out, err = scanOrder(tx.QueryRow(ctx, "SELECT "+orderColumns+" FROM orders WHERE id=$1 FOR UPDATE", id))
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrNotFound
		}
		if err != nil {
			return err
		}
		if !CanTransition(out.Status, status) {
			return invalid("that order status change is not allowed")
		}
		if status == "shipped" && (len(tracking) < 3 || len(tracking) > 100) {
			return invalid("add a tracking reference before dispatch")
		}
		if status == "cancelled" {
			lines := append([]OrderLine(nil), out.Lines...)
			sort.Slice(lines, func(i, j int) bool { return lines[i].ProductID < lines[j].ProductID })
			for _, l := range lines {
				if _, err = tx.Exec(ctx, "UPDATE products SET stock=stock+$2, revision=revision+1 WHERE id=$1", l.ProductID, l.Quantity); err != nil {
					return err
				}
				if err = stockMovement(ctx, tx, l.ProductID, id, l.Quantity, "cancelled demo order"); err != nil {
					return err
				}
			}
		}
		// Refunds do not restock goods until inspection.
		if status == "cancelled" || status == "refunded" {
			out.PaymentStatus = "demo_reversed"
		}
		out.Status = status
		out.Tracking = tracking
		out.Timeline = append(out.Timeline, TimelineEvent{Status: status, At: time.Now().UTC()})
		_, err = tx.Exec(ctx, "UPDATE orders SET data=$2 WHERE id=$1", id, out)
		return err
	})
	return out, err
}
func (s *Store) Audit(ctx context.Context, actor, action, id string) error {
	_, err := s.DB.Exec(ctx, "INSERT INTO audit(id,actor,action,entity_id,at) VALUES($1,$2,$3,$4,$5)", ID(), actor, action, id, time.Now().UTC())
	return err
}
func (s *Store) Seed(ctx context.Context, products []ProductData) error {
	return s.transaction(ctx, func(tx pgx.Tx) error {
		for i, p := range products {
			live := p
			doc := Product{ID: fmt.Sprintf("seed-%02d", i+1), ProductData: p, Stock: 24 + i*3, Status: "published", Live: &live, Revision: 1, UpdatedAt: time.Now().UTC().Add(-time.Duration(i) * time.Minute)}
			if err := insertProduct(ctx, tx, doc, true); err != nil {
				return err
			}
		}
		return nil
	})
}
