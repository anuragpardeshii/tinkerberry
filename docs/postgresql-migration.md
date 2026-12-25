# Move an existing Tinkerberry database to PostgreSQL

New installations can run `npm start`; PostgreSQL starts on loopback port 5434 and the eight sample listings are seeded. Existing MongoDB data is **not** copied automatically at app startup.

The import tool preserves product IDs, draft/live content, stock/revisions, order IDs and access hashes, order timelines, enquiries, audit history and stock movements. Admin sessions are deliberately invalidated; sign in again after cutover. Uploaded files remain in the existing upload directory and must be copied separately when changing hosts.

## Offline cutover

1. Stop the old API and all other writers. Keep MongoDB available for export and retain its original volume/backup. Avoid writes to either store during cutover.
2. Export a consistent snapshot using `scripts/export-mongo.js`. For the original local Docker setup, run from the repository root:

   ```bash
   umask 077
   docker exec -i tinkerberry-mongo-1 mongosh --quiet --file /dev/stdin \
     < scripts/export-mongo.js > /tmp/tinkerberry-mongo-export.json
   ```

   The script defaults to database `tinkerberry`; pass `-e MONGODB_DATABASE=your_database` to `docker exec` for a different name. For a hosted source, run the script with an authenticated `mongosh` connection using your normal secure credential workflow. This export contains customer information and access hashes: keep it outside Git and restrict access.
3. Start an **empty** PostgreSQL database. For local development:

   ```bash
   docker compose -p tinkerberry up -d --wait postgres
   ```

   Do not start the API or seed the destination before importing. If it already contains data, create a separate database rather than deleting records. The importer refuses a nonempty destination and rolls back on any invalid record or constraint failure.
4. Import using Go 1.25+ from the repository root:

   ```bash
   DATABASE_URL='postgres://tinkerberry:tinkerberry_local@127.0.0.1:5434/tinkerberry?sslmode=disable' \
     go -C backend run ./cmd/import-mongo /tmp/tinkerberry-mongo-export.json
   ```

   For Render, use its external connection URL with TLS when importing from your machine. Enter credentials through your shell's secure environment workflow instead of saving them in commands or source files. Switch the API to Render's internal URL after import. The importer supports JSON archives up to 100 MiB; larger stores need a streaming/batched migration plan.
5. Update `.env` or Render to use `DATABASE_URL`; remove `MONGODB_URI` and `MONGODB_DATABASE`. Set `SEED_CATALOG=false` if you do not want sample products added. Vercel's `BACKEND_URL` is unchanged.
6. Start the new API, then check record counts, draft/live visibility, stock, historical order access, admin login and product images before reopening writes. A local query:

   ```bash
   docker compose -p tinkerberry exec -T postgres psql -U tinkerberry -d tinkerberry \
     -c "SELECT 'products' AS table_name,count(*) FROM products UNION ALL SELECT 'orders',count(*) FROM orders UNION ALL SELECT 'enquiries',count(*) FROM enquiries;"
   ```

7. Retain the original MongoDB backup according to your retention policy. Remove the temporary export securely after verification. Do not use `docker compose down -v` or `--remove-orphans` during the transition; the original MongoDB volume is intentionally preserved.

If verification fails before reopening writes, stop the new API and return to the previous Git revision/configuration and original MongoDB data. Once new writes reach PostgreSQL, rollback requires reconciling those writes; switching back blindly would lose them. Schema migrations are forward-only and versioned; back up PostgreSQL before future schema changes.
