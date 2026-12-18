package shop

import (
	"bytes"
	"context"
	"crypto/subtle"
	"encoding/json"
	"errors"
	"fmt"
	"image"
	"image/jpeg"
	_ "image/png"
	"io"
	"log"
	"net"
	"net/http"
	"net/mail"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/jackc/pgx/v5"
	"golang.org/x/crypto/bcrypt"
)

type Config struct {
	Origin, AdminEmail, AdminPassword, Uploads, WebDir string
	Demo, Secure, APIOnly                              bool
}
type Server struct {
	store    *Store
	cfg      Config
	password []byte
	mu       sync.Mutex
	attempts map[string][]time.Time
}
type Session struct {
	ID        string
	Email     string
	ExpiresAt time.Time
}

func NewServer(store *Store, cfg Config) (*Server, error) {
	if !cfg.Demo && len(cfg.AdminPassword) < 16 {
		return nil, errors.New("production requires ADMIN_PASSWORD of at least 16 characters")
	}
	if !cfg.Demo && !cfg.Secure {
		return nil, errors.New("production requires COOKIE_SECURE=true and an HTTPS reverse proxy")
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(cfg.AdminPassword), bcrypt.DefaultCost)
	if err != nil {
		return nil, err
	}
	if err = os.MkdirAll(cfg.Uploads, 0700); err != nil {
		return nil, err
	}
	return &Server{store: store, cfg: cfg, password: hash, attempts: map[string][]time.Time{}}, nil
}
func JSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}
func Fail(w http.ResponseWriter, status int, message string) {
	JSON(w, status, map[string]string{"error": message})
}
func decode(w http.ResponseWriter, r *http.Request, v any) bool {
	r.Body = http.MaxBytesReader(w, r.Body, 128<<10)
	d := json.NewDecoder(r.Body)
	d.DisallowUnknownFields()
	if err := d.Decode(v); err != nil {
		Fail(w, 422, "check the information in your request")
		return false
	}
	var extra any
	if d.Decode(&extra) != io.EOF {
		Fail(w, 422, "send one JSON object")
		return false
	}
	return true
}
func (s *Server) Handler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/v1/health", s.health)
	mux.HandleFunc("GET /api/v1/products", s.products)
	mux.HandleFunc("GET /api/v1/products/{slug}", s.product)
	mux.HandleFunc("POST /api/v1/orders", s.checkout)
	mux.HandleFunc("GET /api/v1/orders/{id}", s.order)
	mux.HandleFunc("POST /api/v1/enquiries", s.enquiry)
	mux.HandleFunc("POST /api/v1/auth/login", s.login)
	mux.HandleFunc("POST /api/v1/auth/demo", s.demoLogin)
	mux.HandleFunc("POST /api/v1/auth/logout", s.logout)
	mux.HandleFunc("GET /api/v1/auth/me", s.me)
	mux.HandleFunc("GET /api/v1/admin/products", s.guard(s.adminProducts))
	mux.HandleFunc("POST /api/v1/admin/products", s.guard(s.createProduct))
	mux.HandleFunc("PUT /api/v1/admin/products/{id}", s.guard(s.editProduct))
	mux.HandleFunc("POST /api/v1/admin/products/{id}/{action}", s.guard(s.productAction))
	mux.HandleFunc("POST /api/v1/admin/media", s.guard(s.upload))
	mux.HandleFunc("GET /api/v1/admin/orders", s.guard(s.adminOrders))
	mux.HandleFunc("PATCH /api/v1/admin/orders/{id}", s.guard(s.updateOrder))
	mux.HandleFunc("GET /api/v1/admin/enquiries", s.guard(s.adminEnquiries))
	mux.HandleFunc("PATCH /api/v1/admin/enquiries/{id}", s.guard(s.updateEnquiry))
	mux.HandleFunc("GET /api/v1/admin/audit", s.guard(s.audit))
	mux.HandleFunc("GET /uploads/{name}", s.image)
	mux.HandleFunc("/api/", func(w http.ResponseWriter, r *http.Request) { Fail(w, 404, "endpoint not found") })
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != "GET" && r.Method != "HEAD" {
			Fail(w, 405, "method not allowed")
			return
		}
		if s.cfg.APIOnly {
			Fail(w, 404, "frontend is hosted separately; API routes start at /api/v1")
			return
		}
		p := filepath.Join(s.cfg.WebDir, filepath.Clean("/"+r.URL.Path))
		info, err := os.Stat(p)
		if err == nil && !info.IsDir() {
			http.ServeFile(w, r, p)
			return
		}
		if strings.Contains(filepath.Base(r.URL.Path), ".") {
			http.NotFound(w, r)
			return
		}
		http.ServeFile(w, r, filepath.Join(s.cfg.WebDir, "index.html"))
	})
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("Referrer-Policy", "no-referrer")
		w.Header().Set("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
		w.Header().Set("Content-Security-Policy", "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; font-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'")
		if strings.HasPrefix(r.URL.Path, "/api/") {
			w.Header().Set("Cache-Control", "no-store")
		}
		if r.Method != "GET" && r.Method != "HEAD" && r.Method != "OPTIONS" {
			origin := r.Header.Get("Origin")
			allowed := false
			for _, o := range strings.Split(s.cfg.Origin, ",") {
				if origin == strings.TrimSpace(o) {
					allowed = true
				}
			}
			if !allowed {
				Fail(w, 403, "request origin not allowed")
				return
			}
		}
		defer func() {
			if x := recover(); x != nil {
				log.Printf("request panic: %T", x)
				Fail(w, 500, "something went wrong; please try again")
			}
		}()
		mux.ServeHTTP(w, r)
	})
}
func (s *Server) limited(r *http.Request, group string, limit int) bool {
	ip, _, _ := net.SplitHostPort(r.RemoteAddr)
	key := group + ip
	s.mu.Lock()
	defer s.mu.Unlock()
	now := time.Now()
	if len(s.attempts) > 10000 {
		for k, list := range s.attempts {
			if len(list) == 0 || now.Sub(list[len(list)-1]) > time.Minute {
				delete(s.attempts, k)
			}
		}
		if len(s.attempts) > 10000 {
			return true
		}
	}
	list := s.attempts[key]
	recent := []time.Time{}
	for _, t := range list {
		if now.Sub(t) < time.Minute {
			recent = append(recent, t)
		}
	}
	if len(recent) >= limit {
		s.attempts[key] = recent
		return true
	}
	s.attempts[key] = append(recent, now)
	return false
}
func (s *Server) session(r *http.Request) (Session, bool) {
	var session Session
	cookie, err := r.Cookie("tb_session")
	if err != nil {
		return session, false
	}
	err = s.store.DB.QueryRow(r.Context(), "SELECT id,email,expires_at FROM sessions WHERE id=$1 AND expires_at > now()", Hash(cookie.Value)).Scan(&session.ID, &session.Email, &session.ExpiresAt)
	return session, err == nil
}
func (s *Server) guard(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if _, ok := s.session(r); !ok {
			Fail(w, 401, "sign in to your studio to continue")
			return
		}
		next(w, r)
	}
}
func (s *Server) makeSession(w http.ResponseWriter, r *http.Request) {
	token := ID() + ID()
	session := Session{ID: Hash(token), Email: s.cfg.AdminEmail, ExpiresAt: time.Now().Add(8 * time.Hour)}
	if _, err := s.store.DB.Exec(r.Context(), "INSERT INTO sessions(id,email,expires_at) VALUES($1,$2,$3)", session.ID, session.Email, session.ExpiresAt); err != nil {
		Fail(w, 500, "could not start a session")
		return
	}
	// Expired sessions are always rejected at lookup; prune them on successful login.
	_, _ = s.store.DB.Exec(r.Context(), "DELETE FROM sessions WHERE expires_at <= now()")
	http.SetCookie(w, &http.Cookie{Name: "tb_session", Value: token, Path: "/", HttpOnly: true, Secure: s.cfg.Secure, SameSite: http.SameSiteStrictMode, MaxAge: 28800})
	JSON(w, 200, map[string]any{"email": s.cfg.AdminEmail, "role": "owner", "demo": s.cfg.Demo})
}
func (s *Server) login(w http.ResponseWriter, r *http.Request) {
	if s.limited(r, "login", 8) {
		Fail(w, 429, "too many attempts; try again in a minute")
		return
	}
	var in struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if !decode(w, r, &in) {
		return
	}
	passOK := bcrypt.CompareHashAndPassword(s.password, []byte(in.Password)) == nil
	if s.cfg.AdminPassword == "" || !passOK || subtle.ConstantTimeCompare([]byte(strings.ToLower(in.Email)), []byte(strings.ToLower(s.cfg.AdminEmail))) != 1 {
		Fail(w, 401, "email or password is incorrect")
		return
	}
	s.makeSession(w, r)
}
func (s *Server) demoLogin(w http.ResponseWriter, r *http.Request) {
	if !s.cfg.Demo {
		Fail(w, 404, "not found")
		return
	}
	if s.limited(r, "login", 8) {
		Fail(w, 429, "please wait a minute")
		return
	}
	s.makeSession(w, r)
}
func (s *Server) me(w http.ResponseWriter, r *http.Request) {
	if session, ok := s.session(r); ok {
		JSON(w, 200, map[string]any{"email": session.Email, "role": "owner", "demo": s.cfg.Demo})
	} else {
		Fail(w, 401, "not signed in")
	}
}
func (s *Server) logout(w http.ResponseWriter, r *http.Request) {
	if c, err := r.Cookie("tb_session"); err == nil {
		_, _ = s.store.DB.Exec(r.Context(), "DELETE FROM sessions WHERE id=$1", Hash(c.Value))
	}
	http.SetCookie(w, &http.Cookie{Name: "tb_session", Value: "", Path: "/", MaxAge: -1, HttpOnly: true, Secure: s.cfg.Secure, SameSite: http.SameSiteStrictMode})
	JSON(w, 200, map[string]bool{"ok": true})
}
func (s *Server) health(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
	defer cancel()
	if s.store.DB.Ping(ctx) != nil {
		Fail(w, 503, "database unavailable")
		return
	}
	JSON(w, 200, map[string]any{"ok": true, "demo": s.cfg.Demo, "paymentsEnabled": false})
}
func (s *Server) products(w http.ResponseWriter, r *http.Request) {
	ps, err := s.store.Products(r.Context(), false)
	if err != nil {
		Fail(w, 503, "the toy shelf is taking a moment; please try again")
		return
	}
	out := []Product{}
	q := strings.ToLower(r.URL.Query().Get("q"))
	category := r.URL.Query().Get("category")
	for _, p := range ps {
		if q != "" && !strings.Contains(strings.ToLower(p.Name+" "+p.Description+" "+p.Category), q) {
			continue
		}
		if category != "" && p.Category != category {
			continue
		}
		out = append(out, p)
	}
	JSON(w, 200, out)
}
func (s *Server) product(w http.ResponseWriter, r *http.Request) {
	ps, err := s.store.Products(r.Context(), false)
	if err != nil {
		Fail(w, 503, "catalogue unavailable")
		return
	}
	for _, p := range ps {
		if p.Slug == r.PathValue("slug") {
			JSON(w, 200, p)
			return
		}
	}
	Fail(w, 404, "this little wonder is not on the shelf")
}
func (s *Server) adminProducts(w http.ResponseWriter, r *http.Request) {
	ps, err := s.store.Products(r.Context(), true)
	if err != nil {
		Fail(w, 500, "could not load products")
		return
	}
	JSON(w, 200, ps)
}
func (s *Server) saveProduct(w http.ResponseWriter, r *http.Request, id string) {
	var in ProductInput
	if !decode(w, r, &in) {
		return
	}
	p, err := s.store.SaveProduct(r.Context(), id, in)
	if err != nil {
		s.writeError(w, err)
		return
	}
	s.record(r, "product.saved", p.ID)
	JSON(w, 200, p)
}
func (s *Server) createProduct(w http.ResponseWriter, r *http.Request) { s.saveProduct(w, r, "") }
func (s *Server) editProduct(w http.ResponseWriter, r *http.Request) {
	s.saveProduct(w, r, r.PathValue("id"))
}
func (s *Server) productAction(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Revision int `json:"revision"`
	}
	if !decode(w, r, &in) {
		return
	}
	p, err := s.store.Publish(r.Context(), r.PathValue("id"), in.Revision, r.PathValue("action"))
	if err != nil {
		s.writeError(w, err)
		return
	}
	s.record(r, "product."+r.PathValue("action"), p.ID)
	JSON(w, 200, p)
}
func (s *Server) writeError(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, ErrConflict), errors.Is(err, ErrStock):
		Fail(w, 409, err.Error())
	case errors.Is(err, ErrNotFound), errors.Is(err, pgx.ErrNoRows):
		Fail(w, 404, "item not found")
	case duplicateKey(err):
		Fail(w, 409, "that SKU or product URL already exists")
	default:
		var validation validationError
		if errors.As(err, &validation) {
			Fail(w, 422, validation.Error())
		} else {
			log.Printf("storage operation failed: %T", err)
			Fail(w, 500, "could not save your changes; please try again")
		}
	}
}
func (s *Server) record(r *http.Request, action, id string) {
	if err := s.store.Audit(r.Context(), s.cfg.AdminEmail, action, id); err != nil {
		log.Printf("audit write failed for %s", action)
	}
}
func (s *Server) checkout(w http.ResponseWriter, r *http.Request) {
	if !s.cfg.Demo {
		Fail(w, 503, "checkout opens when payment and delivery services are configured")
		return
	}
	if s.limited(r, "checkout", 20) {
		Fail(w, 429, "please wait a moment before trying again")
		return
	}
	var in CheckoutInput
	if !decode(w, r, &in) {
		return
	}
	key, token := r.Header.Get("Idempotency-Key"), r.Header.Get("X-Order-Token")
	if len(key) < 16 || len(key) > 100 || len(token) < 32 || len(token) > 128 {
		Fail(w, 422, "checkout session is invalid; refresh and try again")
		return
	}
	order, err := s.store.CreateOrder(r.Context(), in, key, token)
	if err != nil {
		s.writeError(w, err)
		return
	}
	JSON(w, 201, order)
}
func (s *Server) order(w http.ResponseWriter, r *http.Request) {
	if s.limited(r, "order", 60) {
		Fail(w, 429, "please wait a moment")
		return
	}
	token := r.Header.Get("X-Order-Token")
	if len(token) < 32 {
		Fail(w, 404, "order not found")
		return
	}
	o, err := s.store.Order(r.Context(), r.PathValue("id"), token)
	if err != nil {
		Fail(w, 404, "order not found")
		return
	}
	JSON(w, 200, o)
}
func (s *Server) adminOrders(w http.ResponseWriter, r *http.Request) {
	out, err := s.store.Orders(r.Context())
	if err != nil {
		Fail(w, 500, "orders unavailable")
		return
	}
	JSON(w, 200, out)
}
func (s *Server) updateOrder(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Status   string `json:"status"`
		Tracking string `json:"tracking"`
	}
	if !decode(w, r, &in) {
		return
	}
	o, err := s.store.UpdateOrder(r.Context(), r.PathValue("id"), in.Status, in.Tracking)
	if err != nil {
		s.writeError(w, err)
		return
	}
	s.record(r, "order."+in.Status, o.ID)
	JSON(w, 200, o)
}
func (s *Server) upload(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, 6<<20)
	if err := r.ParseMultipartForm(6 << 20); err != nil {
		Fail(w, 422, "choose a JPG or PNG smaller than 5 MB")
		return
	}
	defer r.MultipartForm.RemoveAll()
	f, _, err := r.FormFile("image")
	if err != nil {
		Fail(w, 422, "choose an image")
		return
	}
	defer f.Close()
	data, err := io.ReadAll(io.LimitReader(f, (5<<20)+1))
	if err != nil || len(data) > 5<<20 {
		Fail(w, 422, "image is too large")
		return
	}
	cfg, format, err := image.DecodeConfig(bytes.NewReader(data))
	if err != nil || (format != "jpeg" && format != "png") || cfg.Width > 4096 || cfg.Height > 4096 || cfg.Width < 100 || cfg.Height < 100 {
		Fail(w, 422, "use a JPG or PNG between 100 and 4096 pixels on each side")
		return
	}
	img, _, err := image.Decode(bytes.NewReader(data))
	if err != nil {
		Fail(w, 422, "we could not read that image")
		return
	}
	name := ID() + ".jpg"
	path := filepath.Join(s.cfg.Uploads, name)
	dest, err := os.OpenFile(path, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0600)
	if err != nil {
		Fail(w, 500, "could not save image")
		return
	}
	err = jpeg.Encode(dest, img, &jpeg.Options{Quality: 88})
	_ = dest.Close()
	if err != nil {
		_ = os.Remove(path)
		Fail(w, 500, "could not save image")
		return
	}
	s.record(r, "media.uploaded", name)
	JSON(w, 201, map[string]string{"url": "/uploads/" + name})
}
func (s *Server) image(w http.ResponseWriter, r *http.Request) {
	name := r.PathValue("name")
	if filepath.Base(name) != name || len(name) != 36 || !strings.HasSuffix(name, ".jpg") {
		http.NotFound(w, r)
		return
	}
	if _, ok := s.session(r); !ok {
		var visible bool
		err := s.store.DB.QueryRow(r.Context(), "SELECT EXISTS(SELECT 1 FROM products WHERE live->>'image'=$1 AND status <> 'archived')", "/uploads/"+name).Scan(&visible)
		if err != nil || !visible {
			http.NotFound(w, r)
			return
		}
	}
	w.Header().Set("Cache-Control", "private, no-store")
	http.ServeFile(w, r, filepath.Join(s.cfg.Uploads, name))
}
func (s *Server) enquiry(w http.ResponseWriter, r *http.Request) {
	if s.limited(r, "enquiry", 5) {
		Fail(w, 429, "please try again in a minute")
		return
	}
	var in struct {
		Name    string `json:"name"`
		Email   string `json:"email"`
		Kind    string `json:"kind"`
		Message string `json:"message"`
	}
	if !decode(w, r, &in) {
		return
	}
	email, emailErr := mail.ParseAddress(in.Email)
	if emailErr != nil || email.Address != in.Email {
		Fail(w, 422, "enter a valid email address")
		return
	}
	if len(in.Name) < 2 || len(in.Name) > 100 || !strings.Contains(in.Email, "@") || len(in.Email) > 254 || len(in.Message) < 10 || len(in.Message) > 2000 {
		Fail(w, 422, "add your name, email and a message of 10–2000 characters")
		return
	}
	switch in.Kind {
	case "bulk", "support", "newsletter":
	default:
		Fail(w, 422, "unknown enquiry type")
		return
	}
	id := ID()
	_, err := s.store.DB.Exec(r.Context(), "INSERT INTO enquiries(id,name,email,kind,message,status,created_at) VALUES($1,$2,$3,$4,$5,'new',$6)", id, in.Name, in.Email, in.Kind, in.Message, time.Now().UTC())
	if err != nil {
		Fail(w, 500, "could not save your message")
		return
	}
	JSON(w, 201, map[string]string{"id": id, "status": "received"})
}
func (s *Server) adminEnquiries(w http.ResponseWriter, r *http.Request) {
	s.list(w, r, `SELECT jsonb_build_object('_id',id,'name',name,'email',email,'kind',kind,'message',message,'status',status,'createdAt',created_at) FROM enquiries ORDER BY created_at DESC,id LIMIT 200`)
}
func (s *Server) audit(w http.ResponseWriter, r *http.Request) {
	s.list(w, r, `SELECT jsonb_build_object('_id',id,'actor',actor,'action',action,'entityId',entity_id,'at',at) FROM audit ORDER BY at DESC,id LIMIT 200`)
}
func (s *Server) list(w http.ResponseWriter, r *http.Request, query string) {
	rows, err := s.store.DB.Query(r.Context(), query)
	if err != nil {
		Fail(w, 500, "could not load records")
		return
	}
	defer rows.Close()
	out := []json.RawMessage{}
	for rows.Next() {
		var raw json.RawMessage
		if err = rows.Scan(&raw); err != nil {
			Fail(w, 500, "could not load records")
			return
		}
		out = append(out, raw)
	}
	if rows.Err() != nil {
		Fail(w, 500, "could not load records")
		return
	}
	JSON(w, 200, out)
}
func (s *Server) updateEnquiry(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Status string `json:"status"`
	}
	if !decode(w, r, &in) {
		return
	}
	if in.Status != "new" && in.Status != "resolved" {
		Fail(w, 422, "invalid status")
		return
	}
	res, err := s.store.DB.Exec(r.Context(), "UPDATE enquiries SET status=$2 WHERE id=$1", r.PathValue("id"), in.Status)
	if err != nil {
		Fail(w, 500, "could not update enquiry")
		return
	}
	if res.RowsAffected() == 0 {
		Fail(w, 404, "enquiry not found")
		return
	}
	s.record(r, "enquiry."+in.Status, r.PathValue("id"))
	JSON(w, 200, map[string]bool{"ok": true})
}
func Env(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}
func EnvBool(key string) bool    { b, _ := strconv.ParseBool(os.Getenv(key)); return b }
func (s *Server) String() string { return fmt.Sprintf("Tinkerberry (demo=%v)", s.cfg.Demo) }

// ListenAddress preserves explicit local/container configuration and honors the
// dynamically assigned port used by Render and other managed web services.
func ListenAddress() string {
	if address := os.Getenv("API_ADDR"); address != "" {
		return address
	}
	if port := os.Getenv("PORT"); port != "" {
		return "0.0.0.0:" + port
	}
	return "127.0.0.1:8080"
}
