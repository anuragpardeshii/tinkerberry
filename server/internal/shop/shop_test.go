package shop

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"go.mongodb.org/mongo-driver/v2/bson"
	"image"
	"image/color"
	"image/png"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

func sample() ProductInput {
	return ProductInput{ProductData: ProductData{Name: "Test Wonder", Slug: "test-wonder", SKU: "TEST-001", Category: "Art & craft", Description: "A creative little test activity for curious makers.", Price: 50000, MRP: 60000, AgeMin: 36, AgeMax: 96, Minutes: 30, Image: "/art/gift.svg", Color: "#f4e5bc", Skills: []string{"Making"}, Contents: []string{"Paper"}, Steps: []string{"Make something"}, Warning: "Supervise small parts", Materials: "Paper"}, Stock: 10}
}
func customer() Customer {
	return Customer{Name: "Test Parent", Email: "test@example.com", Phone: "9876543210", Address: "12 Example Street", City: "Mumbai", Pincode: "400001"}
}
func TestValidation(t *testing.T) {
	p := sample()
	if err := ValidateProduct(p, true); err != nil {
		t.Fatal(err)
	}
	p.MRP = 1
	if ValidateProduct(p, true) == nil {
		t.Fatal("accepted invalid MRP")
	}
	p = sample()
	p.Image = "https://evil.example/a.jpg"
	if ValidateProduct(p, true) == nil {
		t.Fatal("external image allowed")
	}
	in := CheckoutInput{Customer: customer(), Lines: []CartLine{{ProductID: "one", Quantity: 1}, {ProductID: "one", Quantity: 2}}}
	if ValidateCheckout(in) == nil {
		t.Fatal("duplicate cart line accepted")
	}
	if Shipping(99900) != 0 || Shipping(99899) != 7900 {
		t.Fatal("delivery boundary")
	}
	if CanTransition("shipped", "cancelled") || CanTransition("cancelled", "packing") || !CanTransition("packing", "shipped") {
		t.Fatal("invalid order state machine")
	}
}
func integrationStore(t *testing.T) *Store {
	t.Helper()
	uri := os.Getenv("TEST_MONGODB_URI")
	if uri == "" {
		t.Skip("TEST_MONGODB_URI is required for replica-set integration tests")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	s, err := NewStore(ctx, uri, "tinkerberry_test_"+ID())
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		_ = s.DB.Drop(ctx)
		_ = s.Client.Disconnect(ctx)
	})
	return s
}
func published(t *testing.T, s *Store, in ProductInput) Product {
	t.Helper()
	p, err := s.SaveProduct(context.Background(), "", in)
	if err != nil {
		t.Fatal(err)
	}
	p, err = s.Publish(context.Background(), p.ID, p.Revision, "publish")
	if err != nil {
		t.Fatal(err)
	}
	return p
}
func TestPublishingAndConcurrency(t *testing.T) {
	s := integrationStore(t)
	ctx := context.Background()
	p := published(t, s, sample())
	edit := ProductInput{ProductData: p.ProductData, Stock: p.Stock, Revision: p.Revision}
	edit.Name = "Changed draft title"
	saved, err := s.SaveProduct(ctx, p.ID, edit)
	if err != nil {
		t.Fatal(err)
	}
	ps, err := s.Products(ctx, false)
	if err != nil || len(ps) != 1 || ps[0].Name != "Test Wonder" {
		t.Fatalf("draft leaked: %v %v", ps, err)
	}
	if _, err = s.SaveProduct(ctx, p.ID, edit); !errors.Is(err, ErrConflict) {
		t.Fatal("stale edit accepted", err)
	}
	edit.Revision = saved.Revision
	edit.Slug = "changed-url"
	if _, err = s.SaveProduct(ctx, p.ID, edit); err == nil {
		t.Fatal("published identity changed")
	}
	p, err = s.Publish(ctx, p.ID, saved.Revision, "publish")
	if err != nil {
		t.Fatal(err)
	}
	ps, _ = s.Products(ctx, false)
	if ps[0].Name != edit.Name {
		t.Fatal("publish failed")
	}
	p, err = s.Publish(ctx, p.ID, p.Revision, "archive")
	if err != nil {
		t.Fatal(err)
	}
	edit.ProductData = p.ProductData
	edit.Revision = p.Revision
	p, err = s.SaveProduct(ctx, p.ID, edit)
	if err != nil {
		t.Fatal(err)
	}
	ps, _ = s.Products(ctx, false)
	if len(ps) != 0 {
		t.Fatal("editing archived item restored it")
	}
	if _, err = s.Publish(ctx, p.ID, p.Revision, "review"); err == nil {
		t.Fatal("review restored archive")
	}
}
func TestTransactionalCheckout(t *testing.T) {
	s := integrationStore(t)
	ctx := context.Background()
	in := sample()
	in.Stock = 1
	p := published(t, s, in)
	cart := CheckoutInput{Customer: customer(), Lines: []CartLine{{ProductID: p.ID, Quantity: 1}}, ExpectedTotal: 57900}
	var successes atomic.Int32
	var wg sync.WaitGroup
	for i := 0; i < 8; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			if _, err := s.CreateOrder(ctx, cart, ID(), ID()+ID()); err == nil {
				successes.Add(1)
			} else if !errors.Is(err, ErrStock) {
				t.Errorf("unexpected checkout error: %v", err)
			}
		}()
	}
	wg.Wait()
	if successes.Load() != 1 {
		t.Fatalf("oversold: %d successes", successes.Load())
	}
	orders, err := s.Orders(ctx)
	if err != nil || len(orders) != 1 {
		t.Fatal("order count", len(orders), err)
	}
	o := orders[0]
	if _, err = s.UpdateOrder(ctx, o.ID, "cancelled", ""); err != nil {
		t.Fatal(err)
	}
	if _, err = s.UpdateOrder(ctx, o.ID, "cancelled", ""); err == nil {
		t.Fatal("duplicate cancellation")
	}
	ps, _ := s.Products(ctx, true)
	if ps[0].Stock != 1 {
		t.Fatal("cancellation stock", ps[0].Stock)
	}
	key, token := ID(), ID()+ID()
	first, err := s.CreateOrder(ctx, cart, key, token)
	if err != nil {
		t.Fatal(err)
	}
	again, err := s.CreateOrder(ctx, cart, key, token)
	if err != nil || again.ID != first.ID {
		t.Fatal("idempotency failed", err)
	}
	if _, err = s.CreateOrder(ctx, cart, key, "different-token"); err == nil {
		t.Fatal("idempotency token bypass")
	}
	if _, err = s.Order(ctx, first.ID, "wrong-token"); err == nil {
		t.Fatal("order privacy bypass")
	}
	if _, err = s.Order(ctx, first.ID, token); err != nil {
		t.Fatal(err)
	}
	_, _ = s.UpdateOrder(ctx, first.ID, "cancelled", "")
	bad := cart
	bad.ExpectedTotal = 1
	if _, err = s.CreateOrder(ctx, bad, ID(), ID()+ID()); err == nil {
		t.Fatal("accepted tampered price")
	}
	ps, _ = s.Products(ctx, true)
	if ps[0].Stock != 1 {
		t.Fatal("price mismatch consumed stock")
	}
	bad = cart
	bad.Lines = append(bad.Lines, CartLine{ProductID: "missing", Quantity: 1})
	if _, err = s.CreateOrder(ctx, bad, ID(), ID()+ID()); err == nil {
		t.Fatal("missing product accepted")
	}
	ps, _ = s.Products(ctx, true)
	if ps[0].Stock != 1 {
		t.Fatal("multi-line rollback failed")
	}
}
func TestAuthenticationOriginAndMedia(t *testing.T) {
	s := integrationStore(t)
	app, err := NewServer(s, Config{Origin: "http://localhost:5174", AdminEmail: "owner@example.com", Uploads: t.TempDir(), WebDir: t.TempDir(), Demo: true})
	if err != nil {
		t.Fatal(err)
	}
	h := app.Handler()
	request := func(method, path, body string, cookie *http.Cookie, origin string) *httptest.ResponseRecorder {
		r := httptest.NewRequest(method, path, strings.NewReader(body))
		if origin != "" {
			r.Header.Set("Origin", origin)
		}
		if cookie != nil {
			r.AddCookie(cookie)
		}
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		return w
	}
	if w := request("GET", "/api/v1/admin/products", "", nil, ""); w.Code != 401 {
		t.Fatal("unguarded admin", w.Code)
	}
	if w := request("POST", "/api/v1/auth/demo", "", nil, "http://evil.example"); w.Code != 403 {
		t.Fatal("CSRF bypass", w.Code)
	}
	w := request("POST", "/api/v1/auth/demo", "", nil, "http://localhost:5174")
	if w.Code != 200 {
		t.Fatal(w.Body.String())
	}
	cookie := w.Result().Cookies()[0]
	if !cookie.HttpOnly || cookie.SameSite != http.SameSiteStrictMode {
		t.Fatal("weak cookie")
	}
	w = request("GET", "/api/v1/admin/products", "", cookie, "")
	if w.Code != 200 {
		t.Fatal("valid session rejected")
	}
	var b bytes.Buffer
	mw := multipart.NewWriter(&b)
	f, _ := mw.CreateFormFile("image", "test.png")
	img := image.NewRGBA(image.Rect(0, 0, 100, 100))
	img.Set(0, 0, color.RGBA{255, 100, 50, 255})
	_ = png.Encode(f, img)
	_ = mw.Close()
	r := httptest.NewRequest("POST", "/api/v1/admin/media", &b)
	r.Header.Set("Origin", "http://localhost:5174")
	r.Header.Set("Content-Type", mw.FormDataContentType())
	r.AddCookie(cookie)
	w = httptest.NewRecorder()
	h.ServeHTTP(w, r)
	if w.Code != 201 {
		t.Fatal("upload failed", w.Body.String())
	}
	var out map[string]string
	_ = json.Unmarshal(w.Body.Bytes(), &out)
	if request("GET", out["url"], "", nil, "").Code != 404 {
		t.Fatal("private media leaked")
	}
	if request("GET", out["url"], "", cookie, "").Code != 200 {
		t.Fatal("owner cannot preview image")
	}
	in := sample()
	in.Image = out["url"]
	p := published(t, s, in)
	if request("GET", out["url"], "", nil, "").Code != 200 {
		t.Fatal("published media unavailable")
	}
	_, _ = s.Publish(context.Background(), p.ID, p.Revision, "archive")
	if request("GET", out["url"], "", nil, "").Code != 404 {
		t.Fatal("archived media remained public")
	}
	_, _ = s.DB.Collection("sessions").UpdateMany(context.Background(), bson.M{}, bson.M{"$set": bson.M{"expiresAt": time.Now().Add(-time.Hour)}})
	if request("GET", "/api/v1/admin/products", "", cookie, "").Code != 401 {
		t.Fatal("expired session accepted")
	}
	if _, err = NewServer(s, Config{Uploads: t.TempDir(), Demo: false}); err == nil {
		t.Fatal("unsafe production configuration accepted")
	}
}

func TestListenAddress(t *testing.T) {
	t.Setenv("API_ADDR", "")
	t.Setenv("PORT", "")
	if ListenAddress() != "127.0.0.1:8080" {
		t.Fatal("local default changed")
	}
	t.Setenv("PORT", "10000")
	if ListenAddress() != "0.0.0.0:10000" {
		t.Fatal("managed port not honored")
	}
	t.Setenv("API_ADDR", "127.0.0.1:8081")
	if ListenAddress() != "127.0.0.1:8081" {
		t.Fatal("explicit override ignored")
	}
}

func TestAPIOnlyDoesNotServeStaticFiles(t *testing.T) {
	dir := t.TempDir()
	if err := os.WriteFile(dir+"/index.html", []byte("private build"), 0600); err != nil {
		t.Fatal(err)
	}
	app, err := NewServer(nil, Config{APIOnly: true, Demo: true, Uploads: t.TempDir(), WebDir: dir})
	if err != nil {
		t.Fatal(err)
	}
	for _, path := range []string{"/", "/admin", "/index.html"} {
		w := httptest.NewRecorder()
		app.Handler().ServeHTTP(w, httptest.NewRequest("GET", path, nil))
		if w.Code != 404 || strings.Contains(w.Body.String(), "private build") {
			t.Fatalf("unexpected response for %s: %d", path, w.Code)
		}
	}
}
