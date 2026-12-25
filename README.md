# Tinkerberry

A playful educational-toy concept store and product-management studio, built with **Go, React + TypeScript, and PostgreSQL**. Original SVG illustrations, locally hosted Fraunces / DM Sans fonts, a responsive storefront, and a quieter matching admin portal.

## Start the project

Requirements: Node.js **22.12+** (tested with 24), Go **1.25+**, Docker with Compose. Chrome is needed only for browser tests.

```bash
npm ci
npm ci --prefix frontend
npm start
```

Open **http://127.0.0.1:5174**. The studio is at **http://127.0.0.1:5174/admin**; select **Enter demo studio** for the local preview.

`npm start` starts this project's PostgreSQL database on loopback port **5434**, compiles the Go API on **8080**, and runs Vite on **5174**. Ctrl+C stops the app processes; PostgreSQL and its persistent volume remain. `docker compose -p tinkerberry stop` stops the database without deleting data. Port 5174 avoids another application already using 5173 in this workspace.

Optional configuration: copy `.env.example` to `.env`. The start script reads it without executing shell expressions. Existing environment variables take precedence. Change `WEB_PORT`, `API_ADDR`, `DATABASE_URL` and `APP_ORIGIN` together if changing ports. Vite's API proxy currently targets port 8080.

**Use sample details at checkout.** No money is collected, no packages are dispatched and no emails are sent. Demo sign-in is convenient for a private local preview and must not be exposed as a public admin login.

## What works

- Storefront: original illustrated home, collections, search, price/age/category filters, sorting, product details, delivery preview, saved favourites and comparison.
- Gift finder: age, interests and budget; age eligibility remains mandatory even when no products match.
- Bag and demo checkout: persisted bag, optional gift wrapping/message, server-computed totals, atomic stock deductions, repeat-request protection and private order access.
- Studio: authenticated sessions, overview, product creation/editing, JPEG/PNG uploads, draft/review/publish/archive, featured products, prices, stock, materials, contents, play steps and safety guidance.
- Operations: demo order fulfilment and cancellation, stock recovery, enquiry/newsletter inbox and activity log.
- Supporting content: brand story, play journal, contact/bulk forms, privacy and preview delivery information.

Published content is a snapshot. Editing a live listing keeps its previous version on the storefront until publishing again. Inventory updates immediately when saved. Published URLs and SKUs are immutable. Conflicting inventory edits are rejected instead of overwriting another order's stock change.

For an existing MongoDB installation, follow the [one-time PostgreSQL migration guide](docs/postgresql-migration.md) **before starting the new API**. The importer preserves listings, orders and history; it requires an empty destination.

## Try adding a listing

1. Open the studio → **Products** → **Add product**.
2. Enter its name, URL, SKU, collection and description.
3. Add contents, play steps, materials, age guidance and safety notes.
4. Set selling price, MRP and available units.
5. Upload a JPG/PNG or choose an original preview illustration.
6. **Save draft**, then **Publish to the toy box**. Visit the storefront to see it.

The backend validates publish requirements. Draft images require an authenticated studio session; images become public when used by a visible published listing. Archived listings remain hidden when edited.

## Commands

```bash
npm run build                          # TypeScript check + production React bundle
npm run format                         # Prettier formatting
cd backend && go test ./...             # Unit tests; integration tests skip without URI
```

For database integration tests, start PostgreSQL and run from the repository root:

```bash
TEST_DATABASE_URL='postgres://tinkerberry:tinkerberry_local@127.0.0.1:5434/tinkerberry?sslmode=disable' \
  go -C backend test -race ./...
```

Each integration run uses a random test schema and drops only that schema afterwards. Tests cover concurrent checkout, last-unit protection, idempotency, price tampering, multi-line rollback, cancellation, publishing isolation, archived edits, origin enforcement, session expiry and private uploads.

With the app running:

```bash
npm run test:e2e
npm run test:a11y
node --test tests/mongo-export.test.mjs # BSON export regression tests
```

Browser scripts default to `http://127.0.0.1:5174` and `/usr/bin/google-chrome`; override `E2E_BASE_URL` or `CHROME_PATH`. E2E tests create a labelled sample listing, demo order and support enquiry. They archive the listing afterwards; test orders and messages remain visible for inspection. Screenshots go to `test-results/`.

## Vercel + Render deployment

See [the deployment guide](docs/deployment.md) for exact dashboard settings and copyable environment variables. The Vercel frontend uses `BACKEND_URL`; PostgreSQL and admin credentials belong only on Render. `render.yaml` is an optional paid-service Blueprint, not an automatically applied deployment.

## Production bundle and container

The Go server can serve the built React bundle itself:

```bash
npm run build
cd backend
DEMO_MODE=true SEED_CATALOG=true go run ./cmd/api
```

Then visit `http://127.0.0.1:8080`. For an optional local container build:

```bash
docker compose -p tinkerberry -f compose.yaml -f compose.app.yaml up --build
```

Do not run both methods on the same API port. The container configuration is a local demonstration, with loopback ports and local-only database credentials, not a hardened public deployment.

For real deployment set `DEMO_MODE=false`, `COOKIE_SECURE=true`, a **16+ character `ADMIN_PASSWORD`**, an actual `ADMIN_EMAIL`, and exact HTTPS `APP_ORIGIN` behind an HTTPS reverse proxy. Use an managed PostgreSQL database, persistent media storage and backups. Production mode disables demo sign-in **and checkout** until actual payment and fulfilment adapters are implemented. Do not interpret the Dockerfile as production launch approval.

## Project map

```text
frontend/src/                   React storefront and lazy-loaded studio
frontend/public/art/            Original SVG artwork (no copied competitor assets)
frontend/public/fonts/          Local fonts and OFL licenses
backend/cmd/api/               Go application entry point
backend/internal/shop/         HTTP API, validation, PostgreSQL transactions and tests
backend/data/catalog.json      Eight clearly labelled sample product concepts
scripts/                       Startup, artwork and font helpers
tests/                         Browser and accessibility checks
docs/research/                 Imagimake research and sourced product analysis
docs/planning/                 Product plan and implementation status
```

## Scope and next steps

This is a functional local MVP, not the entire production roadmap. See [implementation status](docs/planning/implementation-status.md) for delivered features, API contracts and launch dependencies. Payment providers, courier serviceability/tracking, email delivery, staff roles/MFA, real compliance documents, returns inspection, tax invoicing and production search/SEO are not implemented.

The API uses Go with pgx and PostgreSQL 17. Versioned SQL migrations run automatically at startup. Product content and immutable order snapshots use JSONB; stock, revisions, sessions and indexes use SQL columns. Node.js remains a development/build tool for React, not the backend.

The storefront uses **Vite React** for this runnable MVP. The research plan's Next.js/SSR public storefront remains a production SEO milestone. Core business logic and data persistence already live in Go/PostgreSQL, so adding SSR does not require rewriting those services.

Tinkerberry is a working brand name; sample products and packaging are original illustrative concepts. Verify the brand name, real assortment, pricing, supplier specifications and safety/compliance documentation before taking actual orders.

Research: [Imagimake overview](docs/research/imagimake-research.md), [15 product deep dives](docs/research/product-deep-dives.md), [full project plan](docs/planning/project-plan.md). Competitor images under `docs/research/images` are research references only and are excluded from the application build.
