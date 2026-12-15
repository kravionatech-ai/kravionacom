# Kraviona Blog-Only MCP Server (`kraviona-blog-mcp`)

Dedicated Model Context Protocol (MCP) server strictly for **Blog Post CRUD** (`contentType: "blog"` only) with complete **SEO, AEO, GEO, and E-E-A-T guidelines, field schemas, and a 100-point audit engine**.

## Scope & Safety
- **Blog Posts Only**: Operates strictly on blog posts (`contentType: "blog"`). News posts (`contentType: "news"`) and all non-blog modules (users, leads, services, projects, redirects, settings, etc.) are excluded and rejected.
- **Slug Protection**: Updating `title` on a post preserves its existing `slug` automatically. Changing a published post's `slug` requires `allowSlugChange: true`.
- **Delete Guard**: Permanent deletion requires `confirmSlug` matching the post's slug or `confirmation: "DELETE_BLOG_POST"`.
- **Live Backend Sync**: Calls Kraviona Backend REST API (`/api/v1/create-post`, `/api/v1/post/:id`, `/api/v1/private/posts`, `/api/v1/private/post/:id`) so Next.js ISR revalidation, Web Push, and chatbot index invalidation trigger automatically.

## Available Tools (8)
1. `get_blog_guidelines` — Full SEO, AEO, GEO & E-E-A-T guidelines, all field specs, and 100-point rubric.
2. `list_blog_categories` — Read-only list of published blog categories.
3. `list_blog_posts` — Paginated blog post listing with `status`, `category`, `search`, and `indexability` filters.
4. `get_blog_post` — Full blog post detail (by `id` or `slug`) + live SEO/AEO/GEO audit report.
5. `audit_blog_post` — Non-mutating 100-point SEO + AEO + GEO + E-E-A-T audit on an existing post or inline draft.
6. `create_blog_post` — Create a blog post supporting all `PostModel` SEO/AEO/GEO/E-E-A-T/media/social fields.
7. `update_blog_post` — Partial or full update by `id` or `targetSlug` across all blog fields.
8. `delete_blog_post` — Confirmed permanent deletion of a blog post by `id` or `slug`.

Also exposes:
- **Resources**: `kraviona://guidelines/blog-aeo-seo-geo`, `kraviona://schema/blog-post`
- **Prompt**: `blog-aeo-seo-geo-writer`

## Setup

```powershell
cd mcp-server
npm install
copy .env.example .env
```

### Authentication (choose one)
1. **Interactive Login (Recommended)**:
   ```powershell
   npm run login
   npm run whoami
   ```
   Logs into `POST /api/v1/mcp-login` as `super_admin` and stores the JWT in `.admin-session` (gitignored).
2. **Environment Variables** (in `mcp-server/.env` or MCP client `env`):
   - `KRAVIONA_MCP_TOKEN=<jwt>` OR
   - `KRAVIONA_IDENTIFIER=<super_admin_email>` + `KRAVIONA_PASSWORD=<password>`

## Commands

```powershell
npm run login   # Save super_admin Bearer token to .admin-session
npm run logout  # Remove .admin-session
npm run whoami  # Verify current API connection & user
npm run tools   # List MCP tools, resources, and prompts
npm run check   # Verify tool names, schemas, and guideline fields
npm test        # Run unit & in-memory MCP protocol CRUD tests
npm start       # Start stdio MCP server
```

## Antigravity / Claude Desktop `mcp_config.json` Example

```json
{
  "mcpServers": {
    "kraviona-blog": {
      "command": "node",
      "args": [
        "c:\\Users\\amar kumar\\Desktop\\Desktop\\kravionacom\\mcp-server\\src\\index.js"
      ],
      "env": {
        "KRAVIONA_API_URL": "https://api.kraviona.com/api/v1",
        "KRAVIONA_SITE_URL": "https://www.kraviona.com"
      }
    }
  }
}
```

## Remote Vercel Deployment (`https://mcp.kraviona.com`)

Deployed on Vercel (`kravionatechs-projects/kraviona-blog-mcp`) using stateless Streamable HTTP (`src/index.js`, `src/http-app.js`, `vercel.json`):

- `GET /` — Service metadata JSON (`blog: /mcp`, `email: /api/email/mcp`)
- `GET /health` — Backend API connectivity check
- `GET /api/email/health` — Email MCP endpoint & OAuth metadata health
- `POST /api/mcp/login` — Obtain Bearer JWT with `super_admin` credentials
- `POST /mcp` — Blog MCP stateless Streamable HTTP endpoint (OAuth 2.1, `Bearer <Kraviona JWT>`, or `x-api-key`)
- `POST /api/email/mcp` — **Email Read & Send MCP** stateless Streamable HTTP endpoint (OAuth 2.1, `Bearer <super_admin JWT>`, or `x-api-key`)

### Connect Email MCP Directly in Claude (Web / Desktop Custom Connector)
1. In **Claude Settings → Connectors → Add custom connector**, enter URL:
   `https://mcp.kraviona.com/api/email/mcp`
2. Click **Connect**. Claude discovers `/.well-known/oauth-protected-resource/api/email/mcp`, redirects to `/oauth/login`, and authenticates your Kraviona `super_admin` account via OAuth 2.1 + PKCE.

### Available Email MCP Tools (11)
1. `get_email_stats` — Unread/sent/received/failed/draft counts + Resend config status
2. `list_email_messages` — Read/search emails across `all`, `received` (inbox), `sent`, `failed`, and `drafts`
3. `read_email_message` — Read full email body, recipients, CC/BCC, and delivery timeline
4. `list_email_conversations` — List/search email threads (`all`, `unread`, `read`, `resolved`, `archived`)
5. `read_email_conversation` — Read a full thread with chronological messages
6. `send_email` — Compose & send a new email (`to`, `cc`, `bcc`, `subject`, `bodyText`, `bodyHtml`)
7. `reply_to_email_conversation` — Reply inside an active email thread
8. `save_email_draft` — Create or update an email draft without sending
9. `send_email_draft` — Send a previously saved draft
10. `update_email_conversation_status` — Mark thread `read`, `unread`, `resolved`, or `archived`
11. `retry_failed_email` — Retry a failed outbound send


