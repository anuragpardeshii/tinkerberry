# New educational-toy brand: product and engineering plan

> **Stack update:** The owner subsequently selected PostgreSQL instead of MongoDB. The implementation now uses React + Go + PostgreSQL; [implementation status](implementation-status.md) and [deployment instructions](../deployment.md) supersede this original research plan’s MongoDB-specific sections.

Planning baseline: 18 December 2026. Status: proposed scope, ready for implementation planning; no application has been built or deployed in this research phase.

## 1. Product decision and assumptions

Build an **India-first, single-brand ecommerce store for physical educational toys**, with a customer website and a separate staff admin portal. Use **Go for business APIs and background workers, React for both interfaces, and MongoDB for persistent business data**. The owner has confirmed this is a new brand inspired by Imagimake. Brand name, visual identity, products and content remain original.

Start with ages 3–10 and approximately 20–40 products across geography/discovery, creative activities, early learning and gifting. These are working assumptions, not owner-confirmed inventory. Defer infant products until suppliers and safety documentation can support them. Model age in months so expansion is possible. Launch in English, INR, India shipping and a single warehouse; support guest checkout and adult customer accounts. No child account is required.

The promise: **choose an appropriate activity confidently, receive it reliably, and get useful help after purchase**. Build a commercially useful catalogue/admin foundation before expanding into subscriptions, marketplace sellers or custom learning applications.

Evidence and limitations are recorded in [the research report](../research/imagimake-research.md). The requested technology stack is respected; Next.js below is a React rendering framework, and all transactional business logic remains in Go.

## 2. What “better” means and how to validate it

| Improvement | Concrete user benefit | Proposed measurement |
| --- | --- | --- |
| Clear suitability | Understand safety age, difficulty, adult help, setup and activity duration. | At least 8 of 10 test adults correctly identify whether a sample kit fits the task. |
| Useful discovery | Filter by age, interest, price, time and help; compare up to three products. | At least 8 of 10 usability participants find a suitable item within two minutes. |
| Explainable gift matching | Recommendations explain the match and respect age, price and available stock. | Completion, result clicks and purchase conversion; no claim of uplift before measurement. |
| Honest delivery | Check serviceability and an estimated arrival window before checkout. | ETA accuracy and late-delivery contacts by courier/pincode. |
| Clear support | Retrieve instructions, report a missing part, or request an eligible return. | Resolution time and repeat contacts per delivered order. |
| Efficient administration | A trained operator can create and publish a complete listing without developer help. | Under ten minutes when prepared assets/data are supplied; zero bypassed mandatory fields. |
| Dependable commerce | Correct inventory, payment and refund handling during retries and failures. | No overselling in the agreed concurrency test; one fulfilment per paid order. |

These are acceptance targets and experiments, not measured current performance. Conduct 8–10 caregiver/gift-buyer interviews, 2–3 teacher conversations, and usability tests before finalizing the assortment and interface. Do not contact participants or external companies without authorization.

## 3. Release scope

| Area | Launch / P0 | After launch / P1 | Later / P2 |
| --- | --- | --- | --- |
| Catalogue | Collections, products, variants, structured attributes, images, instructions, search, filters and comparison. | Synonyms, personalized merchandising and richer video. | Multi-language/localized international catalogues. |
| Buying | Cart, stock/price revalidation, guest checkout, gateway payments, supported shipping, confirmation and tracking. | Controlled COD pilot and additional carriers. | International checkout and marketplaces. |
| Guidance | Rules-based gift finder with match reasons; clear box contents and help level. | Saved preferences and editorial learning sequences. | Optional interactive learning tools after validation. |
| Customer support | Order lookup with verification; cancellation/return requests; support ticket and instructions. | Replacement-part selling, verified reviews, wishlists and restock alerts. | Community features only with separate moderation/privacy design. |
| Admin | Products, media, inventory, orders, shipments, refunds, collections, offers, support, users and audit logs. | CSV imports, richer reports and scheduled campaigns. | Advanced procurement, warehouse and channel synchronization. |
| Institutional sales | Adult school/bulk enquiry form and staff follow-up queue. | Quote workflow, volume tiers and teacher resources. | School accounts, credit terms and procurement integrations. |
| Retention | Optional marketing consent and transactional notifications. | Refill and themed-bundle pilots. | Subscriptions only after repeat demand and unit economics are proven. |

Launch uses **prepacked bundles with their own stock** if bundles are offered. Dynamic bundles that consume several component SKUs need a separate atomic stock design and are P1. Paid reviews, fabricated scarcity, automatic child profiling, AI recommendations, native mobile apps and multi-seller payouts are outside launch scope.

## 4. Customer information architecture and journeys

Routes: `/`, `/shop`, `/collections/:slug`, `/products/:slug`, `/compare`, `/gift-finder`, `/cart`, `/checkout`, `/orders/lookup`, `/account/orders`, `/orders/:id`, `/learn`, `/learn/:slug`, `/bulk-orders`, `/support`, `/about`, and policy pages. Account and staff pages must not be indexed.

**Home:** one clear value proposition; age/interest entry points; featured original products; a short activity demonstration; evidence-based trust information; gifting and bulk enquiry links. Avoid generic claims that every toy improves intelligence.

**Collection/search:** meaningful title, result count, removable filter chips, sort, paginated results, product cards showing price, minimum age, short activity and stock state. Put filters in a mobile drawer. Preserve filter state in URLs. Empty results should suggest which constraint to relax without silently changing it.

**Product detail:** gallery and accessible video; title; total price and MRP when valid; variants; stock; pincode estimate; purchase button; safety age and recommended range; three-step activity explanation; contents with quantities; materials and warnings; assistance/setup/cleanup; reuse/refill expectations; instructions; returns policy. Show unknown duration as unknown until observed. Keep safety-critical data visible rather than buried in tabs.

**Gift finder:** ask age, interest, budget and adult help/time preference. Hard-filter minimum safety age, publish state and availability; rank remaining products using weighted editorial rules. Explain “fits your budget and needs little setup.” Do not claim scientifically personalized learning. For no match, explain the constraint and offer manual browsing. No birthdate or child identity is needed.

**Checkout:** cart → adult contact/address → delivery quote → payment → pending/confirmed result. Guest purchase is first-class. Reprice and recheck stock on the server; ask the shopper to accept any changed total. Offer gateway-hosted UPI/cards and other enabled methods. Never trust a browser callback alone as payment evidence. A pending result must allow safe status checking without suggesting a duplicate payment.

**After purchase:** order summary, timeline, invoice and instructions. Verify guest access via a short-lived single-use link or OTP; an order number alone is insufficient. Cancellation availability depends on actual warehouse state, with a recorded race-safe decision. A submitted return is a request, not an automatically promised refund.

**Visual direction:** original identity; calm background; clear typography; large product photographs; playful accents around activities. Target 360px mobile layouts, keyboard use, accessible errors, useful alt text, visible focus and reduced-motion preferences. No gender-exclusive discovery defaults. Adopt WCAG 2.2 AA as a project target and verify at implementation.

## 5. Admin portal: the core operational product

Separate React application at an admin subdomain. Desktop-first dense tables, with mobile order lookup and essential status actions. Dashboard focuses on action queues: low stock, paid orders awaiting dispatch, payment exceptions, refund failures, support deadlines and incomplete drafts.

### Roles and permissions

| Role | Allowed work | Restrictions |
| --- | --- | --- |
| Owner | Staff roles, business settings, catalogue approval and finance oversight. | MFA; sensitive changes audited. |
| Catalogue editor | Draft/edit products, media, descriptions and collections. | Cannot publish or refund by default. |
| Catalogue manager | Approve/publish/archive products and manage pricing/offers. | No staff-role changes. |
| Operations | Stock receipts/adjustments, pick/pack, labels, shipment updates. | No arbitrary payment-state edits. |
| Support | View necessary order details; tickets, cancellation/return requests. | Mask personal data where unnecessary; refunds require finance approval. |
| Finance | Approve refunds, reconcile payments, invoices and export reports. | No catalogue or access-control administration unless separately granted. |

Permissions are enforced in Go on every action and object, not merely hidden buttons. A small team may assign several roles to one person; do not require several employees to operate the business. Product publication review is an internal workflow, not a requirement to ask the project owner before every software edit.

### Listing workflow

`draft → in_review → published → archived`; rejected review returns to draft. Editing a live listing creates a new draft revision while the published snapshot remains stable. Pricing and availability updates are explicit authorized operations with effective times and audit history. Archived products stay referenced by historical orders.

1. **Basics:** title, original description, slug, product type, collections, supplier and brand.
2. **Suitability:** safety minimum in months, recommended range, warnings, interests, skills practised, difficulty, adult help, player count and validated time estimate.
3. **Contents:** quantities, materials, what must be supplied separately, instructions and refill/replacement compatibility.
4. **Media:** upload original/licensed images, reorder, set primary image and alt text, add approved video/instructions; record rights and evidence.
5. **Variants/pricing:** stable SKU, options, barcode if present, selling price/MRP, tax class, package dimensions and shipping weight. Each sellable variant has stock.
6. **Compliance/fulfilment:** supplier/manufacturer/importer details, origin, applicable certification references, warnings, return eligibility and dispatch lead time.
7. **Preview/review:** mobile and desktop previews; field errors; submit, approve or return with comments; publish and verify public search/product visibility.

Publication requires a unique SKU and slug, at least one approved image, required age/warning information, valid price/tax/shipping attributes and reviewed product claims. Zero stock is permitted as a visible sold-out listing; it must disable purchase. Missing required facts must block publication rather than generate placeholder claims. Validate cross-field conflicts, such as recommendation below minimum safety age.

### Operational workflows

- **Inventory:** receipt, adjustment with reason, reservation, sale allocation, cancellation release, return quarantine and inspected restock. Maintain a movement ledger and reconciliation reports. Do not overwrite stock without an explanation.
- **Orders:** filter by status/date; order timeline; buyer details with access control; payment evidence; pick list; packing; shipping label; tracking; cancellation hold. Staff cannot mark an unpaid prepaid order paid by editing a dropdown.
- **Returns/refunds:** request → eligibility review → return authorization → receipt/inspection when required → refund request → gateway confirmation/failure. Support partial refunds and per-line quantities, with cumulative refund bounds.
- **Promotions:** fixed/percentage offers, eligibility, start/end time, budget/use caps, exclusions and explicit stacking policy. Store usage claims transactionally to prevent concurrent cap bypass.
- **Content:** edit collections, homepage slots, guides and policy versions; preview and sanitize content. Policy changes do not rewrite the policy snapshot attached to past orders.
- **Reports:** net paid sales, refunds, fulfilled orders, low stock, sales by SKU, support reasons and contribution inputs. Define cancellation/refund treatment in each metric. Dashboard revenue is not bank settlement.
- **Imports, P1:** upload → validate → dry-run preview → explicit commit → row-level results. Never silently create duplicates or replace current inventory from a marketing CSV.

## 6. Architecture

Use a **modular monolith**: one Go codebase with domain boundaries, deployed as an API process and a worker process. This provides transactional coordination and operational simplicity. Split services only when measured scaling or team ownership requires it.

```mermaid
flowchart TD
    Buyer[Customer browser] --> Web[React storefront / Next.js]
    Staff[Staff browser] --> Admin[React admin / Vite]
    Web --> API[Go REST API]
    Admin --> API
    API --> DB[(MongoDB replica set)]
    API --> Media[Object storage and CDN]
    API --> Pay[Payment gateway]
    API --> Ship[Shipping provider]
    Pay --> Inbox[Go webhook intake]
    Ship --> Inbox
    Inbox --> DB
    Worker[Go worker] --> DB
    Worker --> Mail[Email provider]
    Worker --> Ship
    Worker --> Pay
```

**Frontend:** React + TypeScript. Next.js for public pages and metadata, with server rendering for product discovery; React/Vite for admin. Share design primitives and generated API types. Use schema-validated forms and a server-state query library selected at implementation. Keep personal account/cart responses uncached. Public catalogue caches need versioned invalidation after publication; stock must be checked live at checkout. [Next.js rendering model](https://nextjs.org/docs/app/getting-started/server-and-client-components), [metadata API](https://nextjs.org/docs/app/api-reference/functions/generate-metadata)

**Backend:** Go standard HTTP stack or a small router, official MongoDB Go driver, explicit request validation and OpenAPI contracts. Domains: identity, catalogue, pricing, inventory, checkout, orders, payments, fulfilment, support, content and reporting. Select supported stable toolchain/library versions when implementation starts and pin them in manifests; this plan does not assert an unverified “latest” version.

**Data and background work:** MongoDB replica set; durable jobs/outbox/inbox stored in MongoDB initially. An outbox is a record committed with a business change, then delivered by a worker, avoiding lost work between a database write and an external call. Workers use leases, bounded retries, dead-letter status and operator replay. Redis and a separate search engine are optional later additions, not mandatory launch dependencies.

**Assets:** object storage and CDN for original images, generated sizes and downloads; database stores metadata and object keys, not image binaries. Private upload quarantine, MIME/magic-byte/size validation, image re-encoding and malware checks for documents. Publish only sanitized derivatives. Draft media and supplier certificates are private; signed previews are short-lived. Prevent arbitrary URL fetches from becoming a server-side request forgery path.

**Provider choices:** evaluate Razorpay as the initial gateway and a shipping aggregator such as Shiprocket or a direct courier; final selection depends on account approval, serviceability, rates, refunds and integration tests. Email is P0; SMS/WhatsApp can follow with appropriate business setup and consent. No paid accounts, messages, domains or live payments are created by this plan.

## 7. MongoDB data model and indexes

Use bounded embedded arrays for contents/media/order lines; reference unbounded histories. Use integer minor units (paise) for money and explicit currency. Store UTC timestamps and format for India. Never calculate money with binary floating point. Tax rates and rounding are versioned and validated with the business accountant; do not assume one rate for every toy/craft.

| Collection | Key fields / purpose | Essential indexes |
| --- | --- | --- |
| `products` | Stable ID, slug, published revision ID, status, collection IDs, searchable attributes. | Unique slug; status + collection + sort key; age/filter indexes chosen from measured queries. |
| `product_revisions` | Product ID, revision, copy, contents, warnings, media, evidence, editorial state. | Unique product ID + revision. |
| `variants` | Product ID, SKU, options, price/MRP in paise, currency, tax class, dimensions, weight, active state. | Unique SKU; product ID + active. |
| `inventory` | Variant ID, warehouse ID, on-hand, reserved, allocated, version. | Unique variant ID + warehouse ID. |
| `stock_movements` | Variant, deltas, reason, actor, order/reservation link, deduplication key. | Unique movement key; variant + creation time. |
| `reservations` | Checkout/order ID, bounded line quantities, state, expiry, revision. | Unique checkout ID; state + expiry. No TTL deletion for unreleased holds. |
| `carts`, `checkout_sessions` | Adult/guest ownership, lines; expiring accepted quote and idempotency reference. | Owner/token hash; expiry cleanup only after holds resolve. |
| `orders` | Order number, immutable line/price/tax/address snapshots, policy version, totals, state/version. | Unique order number; customer + time; state + time. |
| `payments`, `refunds` | Provider/account/environment IDs, order ID, amount/currency, operation state. | Unique provider + account + external ID; unique business operation key. |
| `webhook_events` | Verified provider event, receipt state, processing attempts and minimal retained payload. | Unique provider + account + environment + event ID; state + retry time. |
| `shipments`, `returns` | Order, line quantities, provider IDs, tracking/inspection history. | Unique shipment business key/provider ID; order ID. |
| `customers`, `sessions` | Adult contact, verified channels, permissions, consent; hashed session tokens and expiry. | Partial unique normalized email where supplied; unique session token hash; session TTL. |
| `promotions`, `promotion_uses` | Eligibility, limits, versions and reserved/committed uses. | Unique code; unique promotion + order use. |
| `collections`, `content`, `media` | Merchandising, guides, approved assets and ownership evidence. | Unique slugs/object keys as appropriate. |
| `support_tickets`, `bulk_enquiries` | Adult request, consent, owner, status and timestamps. | Status + assignee + updated time. |
| `jobs`, `outbox`, `audit_logs` | Reliable async work and append-only staff/business history. | Unique operation/event key; status + next attempt; actor/entity + time. |

Declare schema validation, allowed enums, maximum lengths, line-count limits and numeric bounds. Add indexes through versioned migrations, verifying duplicates before unique-index creation. Avoid sharding initially. Use a replica set in local integration tests as well as production because multi-document transactions are required. [MongoDB transaction documentation](https://www.mongodb.com/docs/manual/core/transactions/)

### Inventory and checkout correctness

Invariant: `available = on_hand - reserved - allocated`; all counters are nonnegative and available cannot fall below zero. On-hand includes allocated goods until dispatch; returned goods enter quarantine until inspected.

1. Go validates published variants, quantities, delivery eligibility and server prices, then creates an expiring quote. Client totals are informational only.
2. In a transaction, conditionally increase `reserved` only where sufficient available stock exists for every line. Insert the reservation, pending order and promotion usage hold. Any failed line rolls back the entire checkout.
3. Commit before calling the payment provider. Persist the payment-attempt identity before the call. A timeout is an unknown outcome; reconcile before creating a new attempt. Do not assume every gateway endpoint supports an idempotency header.
4. Verify webhook signatures over raw bytes; durably deduplicate the event; check provider account, order linkage, amount, currency and captured status. Then transactionally convert reserved stock to allocated, commit promotional use and mark the order paid, once.
5. Dispatch reduces on-hand and allocated together. Shipment creation has a unique business key and external reconciliation after uncertain responses.
6. A worker expires unpaid holds with a conditional state transition and releases reservations/promotion usage exactly once. **TTL deletion is not stock release.** MongoDB TTL is asynchronous cleanup. [MongoDB TTL behaviour](https://www.mongodb.com/docs/manual/core/index-ttl/)
7. Late capture after expiry must attempt a fresh all-line allocation. If stock cannot be obtained, move to a payment exception and issue a tracked refund; never silently oversell or discard money received.
8. Cancellation before dispatch releases reservation/allocation transactionally and starts a separate refund if paid. Returned units are not sellable until inspection.

Transaction retries must be bounded and idempotent. Never call a remote payment/shipping API inside a database transaction retry callback. Use transaction read/write concerns appropriate to the operation, monitored retry handling, and unique constraints as the final deduplication protection.

Keep order, payment, shipment and return states separate. Example order progression: pending payment → paid/ready → packing → dispatched → delivered; alternative branches include expired, cancelled and payment exception. Refund processing does not erase the shipment history. A successful browser redirect cannot set `paid`. [Gateway webhook validation, duplicate and ordering guidance](https://razorpay.com/docs/webhooks/validate-test/)

## 8. API surface and integration contract

REST JSON under `/api/v1`. Use OpenAPI as the shared contract and generate TypeScript types. Public read endpoints return only published fields. Every sensitive operation checks role, ownership and allowed state transition.

| Area | Proposed endpoints |
| --- | --- |
| Catalogue | `GET /products`, `GET /products/:slug`, `GET /collections`, `GET /search`, `POST /gift-finder/matches` |
| Cart/checkout | `POST /carts`, `PATCH /carts/:id/items`, `POST /checkout/quotes`, `POST /checkout/sessions`, `GET /checkout/sessions/:id/status` |
| Customer | `POST /auth/start`, `POST /auth/verify`, `POST /auth/logout`, `GET /me`, `GET /me/orders` |
| Order access | `POST /orders/lookup/start`, `POST /orders/lookup/verify`, `GET /orders/:id`, `POST /orders/:id/cancellation-requests`, `POST /orders/:id/return-requests` |
| Staff catalogue | `POST /admin/products`, `PATCH /admin/products/:id/draft`, `POST /admin/products/:id/submit`, `POST /admin/products/:id/publish`, `POST /admin/products/:id/archive` |
| Media | `POST /admin/media/upload-intents`, `POST /admin/media/:id/complete`, `GET /admin/media/:id/status` |
| Operations | `POST /admin/inventory/adjustments`, `GET /admin/orders`, `POST /admin/orders/:id/pack`, `POST /admin/orders/:id/shipments` |
| Finance/support | `POST /admin/refunds`, `GET /admin/payment-exceptions`, `PATCH /admin/support-tickets/:id`, `GET /admin/reports/sales` |
| Integrations | `POST /webhooks/payments/:provider`, `POST /webhooks/shipping/:provider` |

Errors: stable code, safe human message, field errors where useful, and request ID. Use 401/403 for authentication/permission, 409 for stale revision or state conflict, 422 for invalid input and 429 for rate limits. Do not leak account existence in login/lookup responses. Use cursor pagination for operational lists, capped page sizes and deterministic sort order.

Mutations that may be retried take an application `Idempotency-Key`, scoped to authenticated actor or verified guest session and operation. Persist request hash and result; reject reuse with a different body. Admin editing uses an expected revision/ETag to prevent lost updates. These application contracts do not imply universal provider idempotency support.

## 9. Security, privacy, SEO and reliability

**Identity:** staff MFA and revocable sessions, preferably through a suitable identity provider; adult customer email magic link/OTP initially. Hash tokens at rest, use short expiries and one-time consumption, cap attempts and rate-limit sending. Use Secure/HttpOnly cookies, CSRF protection, strict origin/CORS rules and separate staff/customer session scope. No shared admin password or default production credential.

**Access and input:** test authorization against guessed IDs, prohibit arbitrary Mongo query operators from requests, sanitize rich content, validate uploaded files, and keep secrets in a secret manager. Use TLS, least-privilege database/storage credentials, request-body limits, timeouts and dependency scanning. Logs must redact tokens, full addresses and payment payload secrets. Gateway-hosted payment entry means the application does not collect raw card data.

**Privacy:** account belongs to the adult; gift-finder age is a transient preference, not a child profile. No child names, birthdates, photos or learning histories in launch scope. Separate optional marketing permission from necessary transaction communication. Define retention, deletion/export procedures and lawful retention of invoices with counsel. Review DPDP commencement at launch; the rules have phased dates. [Official notification](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf)

**Product compliance:** supplier approval checklist, applicable BIS evidence, manufacturer/importer and country-of-origin details, accurate age/choking warnings, tax/HSN validation, policy versions and a recall/unpublish workflow. A qualified adviser validates applicable Indian consumer, packaging and privacy obligations; this is a software requirements plan, not a legal compliance determination. [BIS scheme](https://www.bis.gov.in/product-certification/products-under-compulsory-certification/scheme-i-mark-scheme/?lang=en), [ecommerce rules](https://consumeraffairs.nic.in/sites/default/files/E%20commerce%20rules.pdf)

**SEO/content:** server-rendered product/category pages; canonical URLs; controlled filter indexing; sitemap; valid product/offer structured data reflecting actual availability; redirects for renamed slugs; original guides; optimized images. Never publish fabricated ratings or competitor product copy. Search engines must not receive private draft/order information through caches or metadata.

**Proposed service targets:** 99.9% monthly API availability; catalogue API p95 below 400ms at 50 requests/second over an agreed dataset; demonstrate 20 concurrent checkout attempts against constrained stock; Core Web Vitals targets LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 at the 75th percentile once field data exists. These are acceptance/design targets, not validated capacity. Freeze a representative load profile before implementation testing.

**Observability:** structured logs, correlation IDs, traces/metrics; alerts on API error rate, payment exceptions, webhook processing age, stuck reservations, negative stock, queue backlog, label/refund failures and backup failures. Reconcile gateway captured/refunded transactions daily against internal records, and investigate settlement differences separately.

**Recovery:** managed backups with proposed RPO ≤1 hour and RTO ≤4 hours, subject to the purchased database tier and tested restore. Conduct a restore rehearsal. Maintain runbooks for payment-provider outage, carrier outage, leaked credential, stock discrepancy, stuck jobs and failed release. A refund or capture of unknown outcome must be reconciled before replay.

## 10. Deployment and repository

Deploy storefront and Go API/worker as containers, admin as static assets, MongoDB as a managed replica set, and media in object storage/CDN. Prefer an appropriate India region where available, after confirming service availability and cost. Use a load balancer/reverse proxy and health/readiness probes. No Kubernetes is needed at launch.

Environments: local, staging and production, with isolated databases, storage, keys and webhook endpoints. Local development uses a transaction-capable replica set and fake provider adapters. Staging uses provider test modes and synthetic customers. Configure production credentials and DNS only when the brand/provider accounts exist and deployment is authorized.

```text
apps/storefront/          React + Next.js + TypeScript
apps/admin/               React + Vite + TypeScript
packages/ui/              Shared accessible components
packages/api-client/      Generated API contracts
services/api/cmd/api/     Go API entrypoint
services/api/cmd/worker/  Go job runner
services/api/internal/    Domain modules and provider adapters
services/api/migrations/  Versioned validation/index/data changes
contracts/openapi.yaml   API contract
infra/                   Containers, environment and deployment templates
docs/                    Research, decisions, runbooks and acceptance scope
```

CI: Go formatting/vet/tests, TypeScript checks, frontend build/lint, contract compatibility, meaningful integration tests and dependency scans. Deployment uses immutable artifacts, secret injection and backward-compatible migrations. Verify health, catalogue publication and test-mode checkout in staging; use a small production smoke purchase only with explicit live-payment authorization. Document rollback including data compatibility, not just container rollback.

## 11. Implementation sequence, effort and acceptance

Indicative effort for an experienced small team: **110–165 person-days**, plus approximately 15–20% contingency, for a credible launch with integrations and quality checks. With two full-time engineers, part-time design/QA/operations and timely decisions, plan **12–16 calendar weeks**. One engineer is more likely to need roughly **6–9 months**. These are planning estimates, not a fixed quote; staffing, integration access, content readiness and product scope dominate the variance.

| Phase | Indicative window | Work and exit criterion |
| --- | --- | --- |
| 0: Validate and define | Weeks 1–2 | Confirm positioning/assortment, supplier evidence, brand direction, wireframes, taxonomy, provider feasibility and backlog. Test adults can understand sample product cards. |
| 1: Foundation | Weeks 2–3 | Repository, CI, environments, Go modules, MongoDB schema/index migrations, staff auth, roles, audit and API conventions. Unauthorized users fail all protected operations. |
| 2: Catalogue and admin | Weeks 3–5 | Listing wizard, media, variants, inventory, review/publication, collections and storefront product/search pages. A staff user publishes an original listing end-to-end. |
| 3: Commerce | Weeks 5–8 | Cart, quotes, reservations, checkout, payment inbox/reconciliation and order access. Duplicate/out-of-order events and last-unit races pass. |
| 4: Fulfilment and support | Weeks 8–10 | Pick/pack, carrier adapter, tracking, returns/refunds, notifications, bulk enquiry and operational dashboard. Test-mode order completes and refunds correctly. |
| 5: Guidance and hardening | Weeks 10–12 | Finder/comparison, SEO, accessibility, performance, security, content QA and backup restore. All release-critical acceptance scenarios pass. |
| 6: Pilot and launch | Weeks 12–16 | Limited pilot, operational rehearsal, reconciliation, fix observed defects, then controlled release. Content and provider readiness are required. |

Approximate effort allocation: discovery/design 12–18 days; foundation/security 12–18; catalogue/admin 22–30; storefront/guidance 18–26; checkout/payments/inventory 20–30; fulfilment/support 12–20; release quality and operations 14–23. Total: 110–165 days. Parallel frontend/backend work is a staffing assumption, not a request to spawn agents in this session.

### Critical acceptance scenarios

1. Editor saves a draft with missing data; publication fails with useful errors. After correction and manager review, the product appears publicly and in search.
2. Two editors update the same revision; the stale write returns a conflict instead of erasing the other edit.
3. Invalid/oversized uploads are rejected; private draft assets cannot be fetched anonymously; valid derivatives have alt text and responsive sizes.
4. Two shoppers attempt the last unit concurrently; at most one reservation succeeds. Multi-line failure leaves no partial stock or promotion holds.
5. Tampered signature or mismatched payment amount cannot mark an order paid. Duplicate events, distinct events for one payment and reordered events cannot duplicate fulfilment or regress state.
6. Worker crashes after durable event receipt; processing resumes once with no lost order, extra stock decrement or duplicate email job.
7. Payment arrives after hold expiry; either fresh stock is allocated or the exception/refund path completes visibly.
8. Shipping API timeout is reconciled; retry does not create another shipment. Courier downtime leaves an actionable queue, not a false dispatched status.
9. Partial and full refunds cannot exceed captured value; unknown gateway outcome stays pending until reconciliation. Returned stock remains quarantined until approved.
10. Customer cannot read another order; support cannot refund or change roles; guessable order IDs and malicious filters do not disclose data.
11. Gift finder respects safety minimum, budget and published/stock state; no-match, missing-data and keyboard/mobile flows work.
12. Stock movement totals reconcile with balances; gateway captures/refunds reconcile with orders; backup restore meets the agreed target.

Test money/state rules with unit tests; database transactions with real replica-set integration tests; provider contracts with test-mode fixtures; critical user flows with browser tests. Manual review covers product accuracy, accessibility, caregiver usefulness and operational recovery. Do not chase meaningless coverage percentages or write tests that merely mirror labels.

## 12. Cost model and commercial readiness

Budget formula: `person-days × agreed blended day rate + contingency + provider/infrastructure + content + physical business costs`. For illustration only, 110–165 days at an assumed ₹8,000/day gives ₹8.8–₹13.2 lakh before contingency and non-development costs; with 20% contingency, ₹10.56–₹15.84 lakh. ₹8,000 is an input for discussion, not a researched market rate or quote.

Reserve a provisional **₹15,000–₹40,000/month** infrastructure envelope for a modest production stack plus staging/backup/monitoring, to be replaced by actual region/tier quotations. This is a budgeting allowance, not verified provider pricing. Payment fees, shipping, SMS/email volume, taxes, domain, staff support and advertising are additional. No commitment is made here.

Physical business costs are separate: supplier minimum orders, product design/tooling, packaging, safety testing, photography, warehouse space, working capital, damaged units and reverse logistics. A software launch cannot proceed responsibly without a sellable, documented assortment and a fulfilment owner.

Contribution per delivered order should be calculated as net sales excluding tax, less product cost, packaging, payment fees, forward freight subsidy, expected return/support cost and attributable acquisition spend. Keep refunds, cancelled orders and COD return-to-origin effects explicit. Do not confuse gross order value with profitable revenue.

## 13. Risk register and unresolved decisions

| Risk | Response / owner |
| --- | --- |
| Brand and inventory unspecified | Business owner chooses name/domain and initial supplier-backed assortment. Software can proceed with clearly synthetic sample data. |
| Incorrect safety or learning claims | Catalogue owner validates packaging/evidence; publication gate and recall workflow. |
| New brand has weak differentiation | Product owner tests a narrow audience and a small assortment before broad expansion. |
| Payment/stock race or unknown API result | Backend owner implements transactions, unique constraints, idempotency, reconciliation and exception queues. |
| Discounts/shipping erase margin | Business/finance owner validates per-order economics before campaigns. |
| Slow carrier/provider onboarding | Operations begins applications early; engineering uses isolated adapters and test mode. |
| Scope grows into marketplace/subscription | Defer until the launch funnel, stock control and support work reliably. |
| Content readiness delays launch | Prepare product templates and ownership/evidence records during foundation work. |

Before production, decide brand/domain, actual products and supplier rights, warehouse/dispatch process, launch geography, shipping/free-shipping threshold, returns/replacements policy, payment/COD policy, legal/tax particulars, privacy contacts, team/budget and hosting/provider accounts. These are launch dependencies; they do not block building the catalogue/admin foundation with synthetic data.

**First implementation milestone:** deliver a secure staff login and an original product's complete journey from draft → media/variant/stock → review → publish → searchable public product page. This proves the requested listing capability before payment complexity is added.
