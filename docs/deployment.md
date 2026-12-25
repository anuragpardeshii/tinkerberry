# Deploy Tinkerberry: Vercel frontend + Render Go API

The repository includes `frontend/vercel.mjs`, `backend/.env.render.example`, and an optional `render.yaml` Blueprint. No deployment credentials are committed.

## 1. PostgreSQL

Create a **Render Postgres** database named `tinkerberry`, using PostgreSQL **17**, in the **same region** as the Go service. Copy its **Internal Database URL** into the backend's `DATABASE_URL`. The database name and credentials are included in that URL; no separate database-name variable is needed. The database user must be able to create tables and indexes for startup migrations.

Use the internal URL only from Render services in the same region. External clients need the external URL with TLS (`sslmode=require` or stricter certificate verification). For another managed provider, use its supplied TLS connection string. Never use the local `127.0.0.1:5434` URL on Render.

Reference: [Create and connect to Render Postgres](https://render.com/docs/postgresql-creating-connecting).

For an existing MongoDB deployment, pause writes and follow [the data migration guide](postgresql-migration.md) before starting the new API. Do not seed a database intended for import.

## 2. Render backend

Create a **Web Service**, connect `anuragpardeshii/tinkerberry`, and select branch `main`.

| Setting | Value |
| --- | --- |
| Language / runtime | Go |
| Root Directory | `backend` |
| Build Command | `go build -tags netgo -ldflags "-s -w" -o bin/tinkerberry ./cmd/api` |
| Start Command | `./bin/tinkerberry` |
| Health Check Path | `/api/v1/health` |
| Persistent disk mount path | `/var/data` |
| Persistent disk size | Start with 1 GB |

Add these Render environment variables, replacing all uppercase placeholders:

```dotenv
DATABASE_URL=postgresql://DB_USER:URL_ENCODED_DB_PASSWORD@YOUR_RENDER_INTERNAL_HOST/tinkerberry
APP_ORIGIN=https://YOUR-VERCEL-PROJECT.vercel.app
ADMIN_EMAIL=pardeshianurag22@gmail.com
ADMIN_PASSWORD=YOUR_UNIQUE_PASSWORD_AT_LEAST_16_CHARACTERS
COOKIE_SECURE=true
DEMO_MODE=false
SEED_CATALOG=true
API_ONLY=true
UPLOAD_DIR=/var/data/uploads
```

- Use a **new website admin password**, not your GitHub password. Enter it directly in Render's dashboard.
- `APP_ORIGIN` is the exact **frontend** origin, with `https://` and no trailing slash/path. For two domains, use a comma-separated list, e.g. `https://your-store.vercel.app,https://www.your-store.com`. Do not use a wildcard. Add only trusted preview origins; do not connect arbitrary PR previews to your production database.
- Render supplies `PORT`; the updated API binds to `0.0.0.0:$PORT`. Leave `API_ADDR` unset on Render. No manual `PORT` value or `WEB_DIR` is necessary in API-only mode.
- `SEED_CATALOG=true` inserts the eight sample concepts if absent without overwriting existing listings. Set it to `false` after the initial deployment when managing a real catalogue.
- `DEMO_MODE=false` disables the public demo-admin button and blocks checkout until payment/delivery integrations exist. The storefront, password-protected studio, uploads and enquiries work. **Do not enable `DEMO_MODE=true` on a public deployment: it also enables passwordless owner access.**
- Uploaded product photos live in `UPLOAD_DIR`. Render's normal filesystem is ephemeral; a **persistent disk requires a paid service**. Without persistent storage, uploaded photos disappear after a restart/redeploy. This app currently uses local media storage; object storage is not connected.

The build uses the Go 1.25 minimum declared in `backend/go.mod`; migrations are embedded in the binary and applied transactionally at startup.

The optional `render.yaml` expresses these settings and asks for secrets on creation. Applying that Blueprint creates a **paid Starter service plus a disk**; it has not been applied automatically. Create the Postgres database separately and supply its internal URL; the Blueprint does not create or delete a database.

After deploying, verify `https://YOUR-RENDER-SERVICE.onrender.com/api/v1/health` returns `ok: true`. The API's root URL returning 404 is expected: the UI is on Vercel.

References: [Go services](https://render.com/docs/deploy-go-nethttp), [port binding](https://render.com/docs/web-services#port-binding), [persistent disks](https://render.com/docs/disks).

## 3. Vercel frontend

Import the same repository into Vercel and use:

| Setting | Value |
| --- | --- |
| Root Directory | `frontend` |
| Framework Preset | Vite |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Node.js Version | 24.x (22.x also works from 22.12 onward) |

Add just **one** Vercel environment variable for the Production environment:

```dotenv
BACKEND_URL=https://YOUR-RENDER-SERVICE.onrender.com
```

Use the **actual Render URL**, not an assumed service name. No `/api` suffix. `frontend/vercel.mjs` fails early if this is missing, uses HTTP or contains a path/credentials. Redeploy Vercel after changing this value: routing is generated at deployment time.

**Do not add `DATABASE_URL` or `ADMIN_PASSWORD` to Vercel. Do not create a `VITE_ADMIN_PASSWORD` or other client-visible secret.** The React code continues to call relative `/api/v1` and `/uploads` paths. Vercel rewrites those requests to Render, keeping session cookies on the frontend's domain. API and upload responses explicitly disable CDN caching. Remaining application routes fall back to the SPA entry point; fonts, art and build assets stay on Vercel. No broad CORS policy or third-party-cookie workaround is needed.

Reference: [programmatic Vercel configuration](https://vercel.com/docs/project-configuration/vercel-ts), [external rewrites](https://vercel.com/docs/routing/rewrites).

## 4. Connect and verify

1. Reserve/create the Vercel project to learn its actual production domain; use that as Render's `APP_ORIGIN`.
2. Deploy Render with PostgreSQL credentials and a persistent upload disk.
3. Copy Render's actual HTTPS URL into Vercel's `BACKEND_URL` and deploy Vercel.
4. If Vercel assigned a different domain, update `APP_ORIGIN` on Render and redeploy the API.
5. Open the Vercel site's `/api/v1/health`, `/shop` and `/admin` directly. Refresh each route to confirm routing works.
6. Sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`. Save a draft, upload an image, publish it and view it from a signed-out browser.
7. Restart Render and confirm the uploaded photo still exists. Confirm the demo sign-in endpoint is unavailable and the API rejects unknown origins.

`403 request origin not allowed` means `APP_ORIGIN` does not match the browser's origin. A frontend build error mentioning `BACKEND_URL` means it is missing from the environment selected for that deployment. A PostgreSQL connection failure usually means `DATABASE_URL`, credentials, database region/access rules, or TLS settings need correction. An initialization failure can also mean the database user lacks schema permissions.

Local build/tests validate the code and configuration; actual Vercel-to-Render routing still requires these checks after your hosted services are created.
