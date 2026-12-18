package main

import (
	"context"
	"encoding/json"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"
	"tinkerberry/server/internal/shop"
)

func main() {
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
	defer cancel()
	store, err := shop.NewStore(ctx, shop.Env("MONGODB_URI", "mongodb://127.0.0.1:27019/?replicaSet=rs0&directConnection=true"), shop.Env("MONGODB_DATABASE", "tinkerberry"))
	if err != nil {
		log.Fatal("MongoDB connection failed. Check MONGODB_URI and the replica set.")
	}
	defer store.Client.Disconnect(context.Background())
	if shop.EnvBool("SEED_CATALOG") {
		raw, err := os.ReadFile("data/catalog.json")
		if err != nil {
			log.Fatal(err)
		}
		var products []shop.ProductData
		if err = json.Unmarshal(raw, &products); err != nil {
			log.Fatal(err)
		}
		if err = store.Seed(ctx, products); err != nil {
			log.Fatal("catalogue seeding failed: ", err)
		}
	}
	cfg := shop.Config{Origin: shop.Env("APP_ORIGIN", "http://localhost:5174,http://127.0.0.1:5174,http://localhost:8080,http://127.0.0.1:8080"), AdminEmail: shop.Env("ADMIN_EMAIL", "admin@tinkerberry.local"), AdminPassword: os.Getenv("ADMIN_PASSWORD"), Uploads: shop.Env("UPLOAD_DIR", "uploads"), WebDir: shop.Env("WEB_DIR", "../web/dist"), Demo: shop.EnvBool("DEMO_MODE"), Secure: shop.EnvBool("COOKIE_SECURE"), APIOnly: shop.EnvBool("API_ONLY")}
	app, err := shop.NewServer(store, cfg)
	if err != nil {
		log.Fatal(err)
	}
	server := &http.Server{Addr: shop.ListenAddress(), Handler: app.Handler(), ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 15 * time.Second, WriteTimeout: 30 * time.Second, IdleTimeout: 60 * time.Second, MaxHeaderBytes: 16 << 10}
	stop := make(chan os.Signal, 1)
	signal.Notify(stop, os.Interrupt, syscall.SIGTERM)
	go func() {
		<-stop
		ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		_ = server.Shutdown(ctx)
	}()
	log.Printf("Tinkerberry API on %s (demo checkout: %v)", server.Addr, cfg.Demo)
	if err = server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		log.Fatal(err)
	}
}
