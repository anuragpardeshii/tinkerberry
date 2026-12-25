# Tinkerberry implementation status

Updated 18 December 2026. This document describes the code delivered in this workspace; the broader research plan is not a claim that every planned integration has shipped.

## Architecture delivered

```mermaid
flowchart LR
  Customer[Customer storefront] --> React[React + TypeScript]
  Owner[Owner studio] --> React
  React --> Go[Go HTTP API]
  Go --> Postgres[(PostgreSQL 17)]
  Go --> Media[Private local media directory]
  Go --> Build[Built React assets]
```

The React application uses Vite and React Router. The studio loads as a separate route chunk. Development proxies `/api` and `/uploads` to Go; the compiled Go service serves the static React application in a single-origin deployment. There is no Node service in the deployed runtime. Next.js/server-rendered product SEO from the original plan is deferred.

Go uses its standard HTTP router, bcrypt password verification, cryptographically random session/order tokens and the pgx v5 PostgreSQL driver and a bounded connection pool. Money is stored in integer paise. PostgreSQL transactions commit orders and stock changes atomically. Row locks acquired in product-ID order prevent overselling and opposite-cart deadlocks. Transaction-scoped advisory locks serialize repeated idempotency keys.

## Delivered journeys

| Area | Implemented | Current boundary |
| --- | --- | --- |
| Discovery | Collections, text search, age/category/price filters, sorting, wishlist, three-product comparison | In-browser filtering of up to 500 published listings; no full-text search service |
| Gift guidance | Three-question quiz with strict age, interest and budget matching | Rule-based recommendations; no child identity collected |
| Product pages | Original packaging art, description, age/playtime/help, materials, safety notes, contents and play steps | One primary image per product; sample delivery estimate explicitly labelled |
| Checkout | Bag, shipping rule, gift wrapping/note, address validation, authoritative totals, transaction, idempotency | Demo only; no payment authorization, tax invoice or dispatch |
| Order access | Browser-held secret token, status timeline | No customer account or emailed recovery link |
| Product studio | Create/edit, image upload, prices/MRP, stock, taxonomy, featured status, draft/review/publish/archive | One owner role, fixed collections, no variants, bulk CSV or scheduled publishing |
| Fulfilment | Placed → packing → shipped → delivered; cancellation before shipping; demo refund status | Tracking reference entered manually; no carrier webhook; refunds do not move money |
| Inbox | Support, bulk enquiries and newsletter consent; resolve/reopen | Stored only; no outbound email, marketing automation or unsubscribe service |
| Content | Brand story, two journal articles, preview policies | Source-managed editorial content; no page builder |

## Data and consistency

Tables: `products`, `orders`, `sessions`, `stock_movements`, `enquiries`, `audit`.

Products retain a draft and a `live` content snapshot in one row using JSONB. Public reads return the live snapshot; unpublished new products and archived products are excluded. A previously published listing retains its existing content during draft edits or review. SKU and URL are immutable after first publication. Upload visibility follows published usage. Archived edits remain archived.

Every product has a revision. Editing, publishing and archiving require that revision. Orders also advance the revision when stock changes, so an old admin screen cannot overwrite a more recent stock deduction. Editing an inventory value changes available stock immediately, independently of content publication.

Checkout validates line quantities, customer details and the expected total. It snapshots live names/SKUs/prices into the order, decrements every line's stock and inserts the order in one transaction. A failed line or changed price rolls back all changes. A unique idempotency key, request hash and hashed order access token prevent duplicate orders and cross-request replay. Cancellations restore stock once within a transaction. Refund status deliberately does not restock uninspected goods.

The activity feed records successful admin operations. These audit writes are currently separate from the business transaction; a logged audit failure does not roll back an otherwise successful action. An atomic audit/outbox is a production milestone.

## API map

All application routes live under `/api/v1`. Mutating requests must include an allowed exact `Origin`. JSON request bodies are capped at 128 KiB; unknown JSON fields are rejected.

| Method | Route | Access / behavior |
| --- | --- | --- |
| GET | `/health` | Database health and demo flag |
| GET | `/products`, `/products/:slug` | Published catalogue |
| POST | `/orders` | Demo order; `Idempotency-Key` and `X-Order-Token` required |
| GET | `/orders/:id` | Matching secret `X-Order-Token` required |
| POST | `/enquiries` | Validated support/bulk/newsletter record |
| POST | `/auth/login`, `/auth/logout` | Owner session lifecycle |
| POST | `/auth/demo` | Available only with `DEMO_MODE=true` |
| GET | `/auth/me` | Current session |
| GET/POST | `/admin/products` | List/create drafts |
| PUT | `/admin/products/:id` | Edit with expected revision |
| POST | `/admin/products/:id/publish` | Validate and replace live snapshot |
| POST | `/admin/products/:id/review` | Mark for review; not a second-person approval |
| POST | `/admin/products/:id/archive` | Hide listing |
| POST | `/admin/media` | JPG/PNG, ≤5 MiB, 100–4096 px per dimension; server re-encodes JPEG |
| GET | `/admin/orders` | Latest 200 orders |
| PATCH | `/admin/orders/:id` | Valid state transition; tracking required to mark shipped |
| GET/PATCH | `/admin/enquiries[/:id]` | Latest 200 messages / resolve or reopen |
| GET | `/admin/audit` | Latest 200 activity records |

Admin routes require a valid server-side session. Session cookies are HttpOnly, SameSite Strict, expire after eight hours, and require Secure in production mode. Session records use hashed tokens, an expiry check and expired-session cleanup on successful sign-in. There are no secrets in the React bundle. Unknown orders return 404 even when an ID exists but the token is wrong.

Local uploads persist on disk outside the public frontend directory. Public access is checked against visible published listings. Production needs object storage, orphan-media cleanup, malware/asset scanning appropriate to the deployment, and a strategy for retained order-image access after a listing is archived.

## Production milestones

1. **Actual brand and assortment:** approved name/identity, supplier products, licensed photography, SKU/variant decisions, verified age/safety/materials data and business compliance review. Sample products must not be represented as certified inventory.
2. **Payment lifecycle:** provider account, checkout adapter, signed and replay-safe webhooks, pending stock reservations/expiry, payment reconciliation, partial/full refund flow and operational alerts. Today `DEMO_MODE=false` intentionally blocks checkout.
3. **Delivery operations:** courier account, live pincode serviceability and rates, shipment creation, AWB/tracking webhooks, address issues, return/RTO lifecycle and notifications.
4. **Accounts and communications:** staff invite/roles, MFA/SSO, password rotation/revocation, customer account/recovery if desired, transactional email and consent/unsubscribe workflows.
5. **Business operations:** tax treatment/invoices approved by the owner, promotions/bundles, variants, returns inspection, supplier documents and batch inventory if needed.
6. **Infrastructure:** authenticated managed PostgreSQL, object storage/CDN, HTTPS, secrets management, backups with restore drill, monitoring, distributed rate limits, pagination/search indexes, atomic audit/outbox and deployment automation.
7. **Discovery and launch QA:** SSR or prerendered product/category metadata, sitemap/canonical/product structured data, verified crawl behavior, analytics consent decisions, accessibility and security review, load testing and payment/courier sandbox acceptance.

## Design and source ownership

Original, editable SVG assets are generated by `scripts/create-art.py`; none of the competitor research photographs ship in the site. Tinkerberry now follows the supplied UI references more closely: a bright yellow full-width header/hero, centered branding, persistent rounded search, illustrated cards, green pill-shaped shopping buttons, compact colourful category tiles and a purple gift section. Flexible page gutters replace the former 1,160–1,320 px content caps; text, forms and dialogs retain readable widths. The home page includes a working age-and-interest finder. Original illustration and paper-note details retain the brand identity. Reduced-motion preferences are honored. Font files are self-hosted with SIL OFL license texts.

The brand deliberately speaks to parents while celebrating children's creativity. No fake reviews, invented buyer counts or certification badges are presented. The local demo disclosures explain the order limitations without exposing database/implementation details in the customer checkout flow.

## Verification performed

- TypeScript strict compilation and Vite production build passed.
- `go test -race ./...` with an actual PostgreSQL database with isolated test schemas passed, including concurrent last-unit purchasing and transaction rollback. `go vet ./...` passed.
- Browser end-to-end flow passed through browsing, saved items, comparison, gift matching, a new listing, publication, private edits, gift-wrapped checkout, protected order access, fulfilment and support inbox.
- Eight primary customer/admin routes were checked at a 390 px mobile viewport with no horizontal document overflow.
- Axe's WCAG 2 A/AA and WCAG 2.1 AA rules found no violations on home, catalogue, product detail, gift finder, contact and admin overview after contrast fixes. This is an automated check, not a claim of complete accessibility conformance or a screen-reader audit.
- Desktop/mobile storefront, admin, editor and order screenshots are saved in `test-results/` on this workspace.
- The complete browser journey also passed against the production frontend served by Go on port 8080.
- The earlier MongoDB version passed Docker build/runtime smoke checks. PostgreSQL-specific verification is recorded below; earlier container checks are not evidence for the new database version.

## PostgreSQL migration

The confirmed stack is React + Go + PostgreSQL, superseding the original plan's MongoDB sections. SQL migrations live in `backend/internal/shop/migrations` and run atomically under a startup advisory lock. Unique SKU/slug/idempotency constraints, nonnegative stock constraints and stock-ledger foreign keys enforce core invariants. Product editorial data and order snapshots use JSONB while searchable identities, inventory, revisions, timestamps, sessions, enquiries and audit metadata use SQL columns. The current MVP still loads at most 500 listings / 200 orders.

A read-only Mongo export script and atomic empty-destination importer preserve IDs, drafts/live snapshots, inventory, orders (including access hashes), enquiries and history. Admin sessions are invalidated at cutover. Existing Mongo data is not deleted. See [migration instructions](../postgresql-migration.md).

PostgreSQL cutover verification (18 December 2026):

- Go race-enabled integration tests and `go vet` passed, including concurrent last-unit purchases, identical-key retries, opposite-order carts, cancellation exactly once, SQL constraints, repeatable startup migrations, and import rollback/access preservation.
- React production build, Vercel routing tests and BSON export regression tests passed.
- Full browser flow passed against PostgreSQL: storefront, listing publication/private drafts, checkout, order privacy/fulfilment, support inbox and eight mobile routes.
- Local import preserved and field-compared 12 listings, 3 historical demo orders, 3 enquiries, 28 audit entries and 3 stock movements. Original MongoDB data remains intact; the private temporary export was removed. Browser tests subsequently add their own labelled sample records.
- The updated Docker image built successfully and passed PostgreSQL startup, health, catalogue, frontend and protected-admin smoke checks. Hosted Vercel/Render services have not been provisioned or redeployed as part of this migration.

## Reference-led storefront update

The refreshed storefront passed the existing end-to-end shopping/admin journey and automated accessibility checks on six routes. Five customer routes were checked at widths of 320, 390, 768, 1440, 1920 and 2560 px with no horizontal document overflow. Desktop outer sections span the viewport. Mobile navigation/saved items, the new age-and-interest finder, and persistent header search were exercised. Final screenshots are saved locally under `test-results/redesign-*.png`.
