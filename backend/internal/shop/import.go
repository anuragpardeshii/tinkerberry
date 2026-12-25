package shop

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"time"

	"github.com/jackc/pgx/v5"
)

// ImportMongo imports the archive produced by scripts/export-mongo.js into an
// empty database, atomically. It intentionally invalidates old admin sessions.
func (s *Store) ImportMongo(ctx context.Context, reader io.Reader) error {
	var archive struct {
		Version  int `json:"version"`
		Products []struct {
			Product
			LegacyID string       `json:"_id"`
			LiveData *ProductData `json:"live"`
		} `json:"products"`
		Orders []struct {
			Order
			LegacyID string `json:"_id"`
			Token    string `json:"tokenHash"`
			Key      string `json:"idempotencyKey"`
			Request  string `json:"requestHash"`
		} `json:"orders"`
		Enquiries []struct {
			ID                                 string `json:"_id"`
			Name, Email, Kind, Message, Status string
			CreatedAt                          time.Time `json:"createdAt"`
		} `json:"enquiries"`
		Audit []struct {
			ID            string `json:"_id"`
			Actor, Action string
			EntityID      string `json:"entityId"`
			At            time.Time
		} `json:"audit"`
		Movements []struct {
			ID        string `json:"_id"`
			ProductID string `json:"productId"`
			OrderID   string `json:"orderId"`
			Delta     int
			Reason    string
			At        time.Time
		} `json:"stock_movements"`
	}
	decoder := json.NewDecoder(io.LimitReader(reader, 100<<20))
	if err := decoder.Decode(&archive); err != nil {
		return fmt.Errorf("invalid archive: %w", err)
	}
	var extra any
	if decoder.Decode(&extra) != io.EOF {
		return fmt.Errorf("archive must contain one JSON object under 100 MiB")
	}
	if archive.Version != 1 {
		return fmt.Errorf("unsupported archive version")
	}
	return s.transaction(ctx, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, "LOCK TABLE products,orders,enquiries,audit,stock_movements,sessions IN ACCESS EXCLUSIVE MODE"); err != nil {
			return err
		}
		var empty bool
		if err := tx.QueryRow(ctx, `SELECT NOT (EXISTS(SELECT 1 FROM products) OR EXISTS(SELECT 1 FROM orders) OR EXISTS(SELECT 1 FROM enquiries) OR EXISTS(SELECT 1 FROM audit) OR EXISTS(SELECT 1 FROM stock_movements) OR EXISTS(SELECT 1 FROM sessions))`).Scan(&empty); err != nil {
			return err
		}
		if !empty {
			return fmt.Errorf("import requires an empty destination; no records were changed")
		}
		for _, p := range archive.Products {
			p.Product.ID = p.LegacyID
			p.Product.Live = p.LiveData
			if p.ID == "" {
				return fmt.Errorf("product is missing its ID")
			}
			if err := ValidateProduct(ProductInput{ProductData: p.ProductData, Stock: p.Stock}, false); err != nil {
				return err
			}
			if p.Live != nil {
				if err := ValidateProduct(ProductInput{ProductData: *p.Live, Stock: p.Stock}, true); err != nil {
					return err
				}
			}
			if err := insertProduct(ctx, tx, p.Product, false); err != nil {
				return err
			}
		}
		for _, o := range archive.Orders {
			o.Order.ID = o.LegacyID
			o.Order.TokenHash = o.Token
			o.Order.IdempotencyKey = o.Key
			o.Order.RequestHash = o.Request
			if o.ID == "" || o.Token == "" || o.Key == "" || o.Request == "" {
				return fmt.Errorf("order is missing its ID or access metadata")
			}
			if err := insertOrder(ctx, tx, o.Order); err != nil {
				return err
			}
		}
		for _, e := range archive.Enquiries {
			if _, err := tx.Exec(ctx, "INSERT INTO enquiries(id,name,email,kind,message,status,created_at) VALUES($1,$2,$3,$4,$5,$6,$7)", e.ID, e.Name, e.Email, e.Kind, e.Message, e.Status, e.CreatedAt); err != nil {
				return err
			}
		}
		for _, a := range archive.Audit {
			if _, err := tx.Exec(ctx, "INSERT INTO audit(id,actor,action,entity_id,at) VALUES($1,$2,$3,$4,$5)", a.ID, a.Actor, a.Action, a.EntityID, a.At); err != nil {
				return err
			}
		}
		for _, m := range archive.Movements {
			if _, err := tx.Exec(ctx, "INSERT INTO stock_movements(id,product_id,order_id,delta,reason,at) VALUES($1,$2,NULLIF($3,''),$4,$5,$6)", m.ID, m.ProductID, m.OrderID, m.Delta, m.Reason, m.At); err != nil {
				return err
			}
		}
		return nil
	})
}
