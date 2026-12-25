// One-time, offline import. Export contains customer data and token hashes:
// keep it outside the repository and delete it after verifying the migration.
package main

import (
	"context"
	"log"
	"os"
	"time"
	"tinkerberry/backend/internal/shop"
)

func main() {
	if len(os.Args) != 2 || os.Getenv("DATABASE_URL") == "" {
		log.Fatal("usage: DATABASE_URL=... go run ./cmd/import-mongo /private/path/export.json")
	}
	file, err := os.Open(os.Args[1])
	if err != nil {
		log.Fatal("could not open archive")
	}
	defer file.Close()
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Minute)
	defer cancel()
	store, err := shop.NewStore(ctx, os.Getenv("DATABASE_URL"))
	if err != nil {
		log.Fatal("PostgreSQL initialization failed")
	}
	defer store.Close()
	if err = store.ImportMongo(ctx, file); err != nil {
		log.Fatal("import failed; transaction rolled back (", err, ")")
	}
	log.Print("Import complete. Existing IDs, published snapshots, stock, orders and history preserved. Sign in again to the studio.")
}
