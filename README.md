# Kraviona

Next.js 16 App Router runs the website, admin, REST API and HTTP MCP transports in one Node process. Backend controllers, models, auth and server handlers live in `backend/src`. The HTTP and local stdio MCP implementations live in `backend/mcp`. The files under `frontend/app/api` only register Next.js routes. Use Node 24. Each folder owns its package.json, lockfile and node_modules. Install both packages before starting Next.js. The backend runs inside Next.js and has no separate server to start.

## Run locally

1. From the repository root run `npm --prefix backend ci` and `npm --prefix frontend ci`. Copy `backend/.env.example` to `backend/.env.local` (for local dev/CLI) and `backend/.env.production` (for production start) only if missing.
2. Configure `MONGO_URI`, `DB_NAME`, independent JWT signing secrets and `REVALIDATION_SECRET`. Set the mail, Cloudinary, web push and AI credentials for the integrations you use. Leave API URL overrides empty for same-origin requests. Set `PORT` in the shell if you need a port other than 3000.
3. From `frontend`, run `npm run dev` or `npm run build` followed by `npm start`. The postbuild script packages static assets alongside `server.js`.
4. Visit `/admin/login` with an active, verified account whose role is exactly `admin`. Existing accounts are unchanged. An account with only the former super_admin or editor role cannot sign in.

## Routing and deployment

Point the existing public, admin, superadmin, api and mcp Kraviona hostnames at the same deployment. Preserve the Host header and terminate HTTPS at the ingress. Forward trusted client IP and protocol headers. The proxy redirects legacy dashboard URLs to /admin and routes API and MCP host roots to their respective handlers. Keep MongoDB reachable from the runtime.

- The public website and admin have separate layouts in `frontend/app/(public)` and `frontend/app/(admin)`.
- `/api/admin/*` aliases `/api/v1/*`. API authorization verifies JWTs and checks active admin membership in MongoDB. Public routes remain under /api/v1. The App Router catch-all adapts requests to the existing Express middleware in-process.
- Blog MCP accepts POST at /api/mcp and /mcp. Email MCP accepts POST at /api/email/mcp and /email/mcp. Configure MCP_PUBLIC_URL with the HTTPS MCP origin, MCP_OAUTH_SECRET and allowed OAuth redirects for remote login. Configure MCP_HTTP_API_KEY for trusted clients only. Use MCP_READ_ONLY and MCP_ALLOW_DELETES to control blog writes.
- From `backend`, local stdio clients use `npm run mcp:login`, then `npm run --silent mcp:stdio` with MCP_SCOPE set to blog or email. Set KRAVIONA_API_URL to the intended API before using the CLI. The CLI does not start with the web app.
- From the repository root run `docker build -f frontend/Dockerfile -t kraviona .`. Inject secrets at runtime. Use Cloudinary or mount durable writable storage at `/app/backend/uploads` for file uploads. Local standalone runs share `backend/uploads` with the development server.

## Checks

Run `npm run lint` and `npm test` in each folder. In `frontend`, also run `npm run typecheck` and `npm run build`. Then run `npm run test:standalone` in `backend` to test the combined build on port 39471. Tests use temporary MongoDB and stub external calls. The first run downloads the MongoDB binary.
