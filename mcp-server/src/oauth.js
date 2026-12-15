import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import express from "express";
import {
  InvalidClientMetadataError,
  InvalidGrantError,
  InvalidScopeError,
  InvalidTargetError,
  InvalidTokenError,
} from "@modelcontextprotocol/sdk/server/auth/errors.js";
import { KravionaBlogApiClient } from "./api-client.js";
import { config } from "./config.js";

export const OAUTH_SCOPES = Object.freeze(["mcp:tools"]);

const ALLOWED_ROLES = new Set(["super_admin", "admin", "editor"]);
const GOOGLE_OAUTH_REDIRECT_HOSTS = new Set([
  "oauth-redirect.googleusercontent.com",
  "oauth-redirect-sandbox.googleusercontent.com",
  "oauth-redirect-test.googleusercontent.com",
]);
const EPHEMERAL_FALLBACK_SECRET = randomBytes(32).toString("hex");

const getAesKey = () => {
  const secret =
    process.env.MCP_OAUTH_SECRET ||
    process.env.JWT_SECRET ||
    config.httpApiKey ||
    EPHEMERAL_FALLBACK_SECRET;
  return createHash("sha256").update(secret).digest();
};

const sealToken = (payload, ttlMs) => {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getAesKey(), iv);
  const data = JSON.stringify({
    ...payload,
    ...(ttlMs ? { exp: Date.now() + ttlMs } : {}),
  });
  const encrypted = Buffer.concat([cipher.update(data, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
};

const unsealToken = (token) => {
  try {
    const raw = Buffer.from(String(token || ""), "base64url");
    if (raw.length < 29) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const ciphertext = raw.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", getAesKey(), iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
    const parsed = JSON.parse(decrypted);
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
};

const normalizeUrl = (value) => {
  try {
    return new URL(String(value)).href.replace(/\/$/, "");
  } catch {
    return "";
  }
};

const redirectAllowed = (uri) => {
  const norm = normalizeUrl(uri);
  if (!norm) return false;
  if (config.oauth.redirectUris.includes(norm)) return true;
  try {
    const parsed = new URL(norm);
    const host = parsed.hostname.toLowerCase();
    if (
      GOOGLE_OAUTH_REDIRECT_HOSTS.has(host) &&
      /^\/(?:r|a)\/[A-Za-z0-9._~-]+$/.test(parsed.pathname) &&
      !parsed.search &&
      !parsed.hash
    ) {
      return true;
    }
    if (
      host === "claude.ai" ||
      host.endsWith(".claude.ai") ||
      host === "claude.com" ||
      host.endsWith(".claude.com") ||
      host === "localhost" ||
      host === "127.0.0.1"
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
};

const assertScopes = (scopes = []) => {
  const requested = scopes.length ? scopes : [...OAUTH_SCOPES];
  if (requested.some((scope) => !OAUTH_SCOPES.includes(scope))) {
    throw new InvalidScopeError("Unsupported MCP OAuth scope");
  }
  return [...new Set(requested)];
};

const assertResource = (resource, publicUrl) => {
  const normBase = normalizeUrl(publicUrl);
  const allowedResources = new Set([
    normBase,
    `${normBase}/mcp`,
    `${normBase}/api/email/mcp`,
    `${normBase}/email/mcp`,
  ]);
  if (!resource) return `${normBase}/mcp`;
  const normReq = normalizeUrl(resource);
  if (!allowedResources.has(normReq)) {
    throw new InvalidTargetError("The requested resource is not this MCP server");
  }
  return normReq;
};

const isAllowedCimdUrl = (clientId) => {
  try {
    const parsed = new URL(String(clientId || ""));
    if (parsed.protocol !== "https:") return false;
    if (!parsed.pathname || parsed.pathname === "/") return false;
    const host = parsed.hostname.toLowerCase();
    if (host === "localhost" || host === "127.0.0.1" || host === "::1") return false;
    return true;
  } catch {
    return false;
  }
};

class StatelessOAuthClientsStore {
  constructor({ fetchImpl } = {}) {
    this.fetchImpl = fetchImpl || globalThis.fetch;
  }

  async getClient(clientId) {
    const id = String(clientId || "");

    // 1. Dynamic Client Registration token (sealed AES-GCM)
    if (id.startsWith("krav_")) {
      const decoded = unsealToken(id.slice(5));
      if (!decoded || decoded.kind !== "client") return undefined;
      return {
        client_id: id,
        client_id_issued_at: decoded.iat,
        client_name: decoded.name || "Claude",
        redirect_uris: decoded.redirectUris,
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        token_endpoint_auth_method: "none",
        scope: OAUTH_SCOPES.join(" "),
      };
    }

    // 2. CIMD (Client ID Metadata Document) — client_id is an https:// JSON URL
    if (isAllowedCimdUrl(id)) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      try {
        const res = await this.fetchImpl(id, {
          method: "GET",
          headers: { Accept: "application/json" },
          signal: controller.signal,
        });
        if (!res.ok) return undefined;
        const meta = await res.json();
        if (!meta || typeof meta !== "object") return undefined;
        if (meta.client_id && normalizeUrl(meta.client_id) !== normalizeUrl(id)) {
          return undefined;
        }
        const redirectUris = Array.isArray(meta.redirect_uris)
          ? meta.redirect_uris.map(normalizeUrl).filter(Boolean)
          : [];
        if (!redirectUris.length || redirectUris.some((u) => !redirectAllowed(u))) {
          return undefined;
        }
        return {
          client_id: id,
          client_name: String(meta.client_name || "Claude").slice(0, 100),
          redirect_uris: redirectUris,
          grant_types: Array.isArray(meta.grant_types)
            ? meta.grant_types
            : ["authorization_code", "refresh_token"],
          response_types: Array.isArray(meta.response_types)
            ? meta.response_types
            : ["code"],
          token_endpoint_auth_method: meta.token_endpoint_auth_method || "none",
          scope: meta.scope || OAUTH_SCOPES.join(" "),
        };
      } catch {
        return undefined;
      } finally {
        clearTimeout(timer);
      }
    }

    return undefined;
  }

  async registerClient(metadata) {
    if (
      !metadata.redirect_uris?.length ||
      metadata.redirect_uris.some((uri) => !redirectAllowed(uri))
    ) {
      throw new InvalidClientMetadataError(
        "Only Claude or localhost OAuth redirect URIs are allowed",
      );
    }

    const iat = Math.floor(Date.now() / 1000);
    const redirectUris = metadata.redirect_uris.map(normalizeUrl);
    const name = String(metadata.client_name || "Claude").slice(0, 100);
    const sealed = sealToken({ kind: "client", iat, name, redirectUris });

    return {
      ...metadata,
      client_id: `krav_${sealed}`,
      client_id_issued_at: iat,
      client_name: name,
      redirect_uris: redirectUris,
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
      scope: OAUTH_SCOPES.join(" "),
    };
  }
}

export class KravionaStatelessOAuthProvider {
  constructor({ publicUrl, apiBaseUrl, fetchImpl } = {}) {
    this.publicUrl = normalizeUrl(publicUrl || config.oauth.publicUrl);
    this.apiBaseUrl = apiBaseUrl || config.apiBaseUrl;
    this.fetchImpl = fetchImpl || globalThis.fetch;
    this.clientsStore = new StatelessOAuthClientsStore({ fetchImpl: this.fetchImpl });
  }

  get resourceUrl() {
    return `${this.publicUrl}/mcp`;
  }

  async authorize(client, params, res) {
    const scopes = assertScopes(params.scopes);
    const resource = assertResource(params.resource, this.publicUrl);
    const requestToken = sealToken(
      {
        kind: "auth_req",
        clientId: client.client_id,
        clientName: String(client.client_name || "MCP app").slice(0, 100),
        redirectUri: normalizeUrl(params.redirectUri),
        state: params.state || "",
        scopes,
        codeChallenge: params.codeChallenge,
        resource,
      },
      10 * 60 * 1000,
    );

    const loginUrl = new URL("/oauth/login", this.publicUrl);
    loginUrl.searchParams.set("request", requestToken);
    res.redirect(302, loginUrl.href);
  }

  async challengeForAuthorizationCode(client, authorizationCode) {
    const decoded = unsealToken(authorizationCode);
    if (!decoded || decoded.kind !== "auth_code" || decoded.clientId !== client.client_id) {
      throw new InvalidGrantError("Invalid or expired authorization code");
    }
    return decoded.codeChallenge;
  }

  async exchangeAuthorizationCode(client, authorizationCode, _codeVerifier, redirectUri, resource) {
    const decoded = unsealToken(authorizationCode);
    if (!decoded || decoded.kind !== "auth_code" || decoded.clientId !== client.client_id) {
      throw new InvalidGrantError("Invalid or expired authorization code");
    }
    if (redirectUri && normalizeUrl(redirectUri) !== decoded.redirectUri) {
      throw new InvalidGrantError("redirect_uri does not match authorization");
    }
    if (resource && normalizeUrl(resource) !== decoded.resource) {
      throw new InvalidTargetError("Token resource does not match authorization");
    }

    const refreshToken = sealToken(
      {
        kind: "refresh",
        clientId: decoded.clientId,
        kravionaJwt: decoded.kravionaJwt,
        scopes: decoded.scopes,
        resource: decoded.resource,
      },
      30 * 24 * 60 * 60 * 1000,
    );

    return {
      access_token: decoded.kravionaJwt,
      token_type: "bearer",
      expires_in: config.oauth.accessTokenTtlSeconds,
      scope: decoded.scopes.join(" "),
      refresh_token: refreshToken,
    };
  }

  async exchangeRefreshToken(client, refreshToken, scopes, resource) {
    const decoded = unsealToken(refreshToken);
    if (!decoded || decoded.kind !== "refresh" || decoded.clientId !== client.client_id) {
      throw new InvalidGrantError("Invalid or expired refresh token");
    }
    const nextScopes = scopes?.length ? assertScopes(scopes) : decoded.scopes;
    if (nextScopes.some((s) => !decoded.scopes.includes(s))) {
      throw new InvalidScopeError("Refresh token cannot gain additional scopes");
    }
    if (resource && normalizeUrl(resource) !== decoded.resource) {
      throw new InvalidTargetError("Refresh token resource does not match");
    }

    const clientApi = new KravionaBlogApiClient({
      apiBaseUrl: this.apiBaseUrl,
      fetchImpl: this.fetchImpl,
      token: decoded.kravionaJwt,
    });
    const me = await clientApi.whoami().catch(() => null);
    const user = me?.user || me?.data || me;
    if (!user || user.isActive === false || !ALLOWED_ROLES.has(String(user.role || "").toLowerCase())) {
      throw new InvalidGrantError("Kraviona session expired; please re-authorize");
    }

    const nextRefreshToken = sealToken(
      {
        kind: "refresh",
        clientId: decoded.clientId,
        kravionaJwt: decoded.kravionaJwt,
        scopes: nextScopes,
        resource: decoded.resource,
      },
      30 * 24 * 60 * 60 * 1000,
    );

    return {
      access_token: decoded.kravionaJwt,
      token_type: "bearer",
      expires_in: config.oauth.accessTokenTtlSeconds,
      scope: nextScopes.join(" "),
      refresh_token: nextRefreshToken,
    };
  }

  async verifyAccessToken(accessToken) {
    const clientApi = new KravionaBlogApiClient({
      apiBaseUrl: this.apiBaseUrl,
      fetchImpl: this.fetchImpl,
      token: accessToken,
    });
    const me = await clientApi.whoami().catch(() => null);
    const user = me?.user || me?.data || me;
    const role = String(user?.role || "").toLowerCase();
    if (!user || user.isActive === false || !ALLOWED_ROLES.has(role)) {
      throw new InvalidTokenError("Invalid or expired Kraviona token");
    }

    return {
      token: accessToken,
      clientId: "kraviona-blog-client",
      scopes: [...OAUTH_SCOPES],
      expiresAt: Math.floor(Date.now() / 1000) + config.oauth.accessTokenTtlSeconds,
      resource: new URL(this.resourceUrl),
      extra: { apiClient: clientApi, user },
    };
  }

  async revokeToken() {
    // Stateless JWT revocation is handled via backend/session expiry
  }
}

const escapeHtml = (value) =>
  String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const renderLoginPage = (res, requestToken, error = "") => {
  const authRequest = unsealToken(requestToken);
  const clientName = String(authRequest?.clientName || "MCP app").slice(0, 100);
  const escapedClientName = escapeHtml(clientName);
  const isEmailMcp = String(authRequest?.resource || "").includes("/email/mcp");
  const serverTitle = isEmailMcp ? "Kraviona Email MCP" : "Kraviona Blog MCP";
  const scopeCopy = isEmailMcp
    ? "Scope: <strong>Email Read &amp; Send</strong> (read inbox &amp; sent messages, threads, compose, reply, and drafts). Active <code>super_admin</code> role required."
    : "Scope: <strong>Blog Posts Only</strong> (create, read, update, delete, SEO/AEO/GEO audit). News &amp; other admin modules are inaccessible.";
  const buttonLabel = isEmailMcp ? "Authorize Email MCP" : "Authorize Blog MCP";
  const introText = isEmailMcp
    ? "Sign in with your Kraviona super admin account to allow this app to read and send Kraviona emails."
    : "Sign in with your Kraviona account to allow this app to access the Blog MCP tools available to your account.";
  res
    .status(error ? 401 : 200)
    .set({
      "Cache-Control": "no-store, no-transform",
      "Content-Security-Policy":
        "default-src 'none'; style-src 'unsafe-inline'; form-action 'self' https://claude.ai https://claude.com https://oauth-redirect.googleusercontent.com https://oauth-redirect-sandbox.googleusercontent.com https://oauth-redirect-test.googleusercontent.com; base-uri 'none'; frame-ancestors 'none'",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
    })
    .type("html")
    .send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Authorize ${escapedClientName} | ${serverTitle}</title><style>
body{margin:0;background:#f5f7f6;color:#102629;font:16px system-ui,-apple-system,sans-serif;min-height:100vh;display:grid;place-items:center}
.panel{width:min(430px,calc(100% - 32px));background:#fff;border:1px solid #dce5e6;border-radius:14px;padding:30px;box-sizing:border-box;box-shadow:0 10px 30px rgba(16,38,41,.08)}
.badge{display:inline-block;background:#e8622a1a;color:#e8622a;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;padding:4px 10px;border-radius:999px;margin-bottom:10px}
h1{font-size:22px;margin:0 0 8px}p{color:#4f6b6f;line-height:1.5;margin:0 0 20px;font-size:14px}
label{display:block;font-size:13px;font-weight:700;margin:14px 0 6px;color:#173f43}
input{width:100%;box-sizing:border-box;border:1px solid #c5d4d6;border-radius:10px;padding:11px 12px;font:inherit;outline:none}
input:focus{border-color:#0f5960}
button{width:100%;margin-top:22px;border:0;border-radius:10px;padding:12px;background:#e8622a;color:#fff;font:inherit;font-weight:700;cursor:pointer}
button:hover{background:#d44d19}
.error{color:#a82828;background:#fff1f1;border:1px solid #f0caca;border-radius:8px;padding:10px;margin-bottom:14px;font-size:13px}
.scope{font-size:12px;color:#5d7679;border-top:1px solid #e5eceb;padding-top:14px;margin-top:20px;line-height:1.5}
</style></head><body><main class="panel">
<div class="badge">${serverTitle}</div>
<h1>Authorize ${escapedClientName}</h1>
<p>${introText}</p>
${error ? `<div class="error">${escapeHtml(error)}</div>` : ""}
<form method="post" action="/oauth/login?request=${escapeHtml(requestToken)}">
<input type="hidden" name="request" value="${escapeHtml(requestToken)}">
<label for="identifier">Email, username, or phone</label>
<input id="identifier" name="identifier" autocomplete="username" required autofocus>
<label for="password">Password</label>
<input id="password" name="password" type="password" autocomplete="current-password" required>
<button type="submit">${buttonLabel}</button>
</form>
<div class="scope">${scopeCopy}</div>
</main></body></html>`);
};

export const createOAuthLoginRouter = ({ apiBaseUrl, fetchImpl } = {}) => {
  const router = express.Router();
  router.use(express.urlencoded({ extended: false, limit: "16kb" }));

  router.get("/oauth/login", (req, res) => {
    const requestToken = String(req.query.request || "");
    const decoded = unsealToken(requestToken);
    if (!decoded || decoded.kind !== "auth_req") {
      return res.status(400).send("Authorization request is invalid or expired. Please reconnect your MCP client.");
    }
    return renderLoginPage(res, requestToken);
  });

  router.post("/oauth/login", async (req, res) => {
    const requestToken = String(req.body?.request || req.query.request || "");
    const decoded = unsealToken(requestToken);
    if (!decoded || decoded.kind !== "auth_req") {
      return res.status(400).send("Authorization request is invalid or expired. Please reconnect your MCP client.");
    }

    const identifier = String(req.body?.identifier || "").trim();
    const password = String(req.body?.password || "");
    if (!identifier || !password) {
      return renderLoginPage(res, requestToken, "Identifier and password are required.");
    }

    let kravionaJwt;
    try {
      const apiClient = new KravionaBlogApiClient({
        apiBaseUrl: apiBaseUrl || config.apiBaseUrl,
        fetchImpl: fetchImpl || globalThis.fetch,
      });
      kravionaJwt = await apiClient.loginWithCredentials(identifier, password);
    } catch (error) {
      return renderLoginPage(
        res,
        requestToken,
        error?.message || "Invalid Kraviona credentials.",
      );
    }

    const code = sealToken(
      {
        kind: "auth_code",
        clientId: decoded.clientId,
        redirectUri: decoded.redirectUri,
        scopes: decoded.scopes,
        codeChallenge: decoded.codeChallenge,
        resource: decoded.resource,
        kravionaJwt,
      },
      5 * 60 * 1000,
    );

    const redirect = new URL(decoded.redirectUri);
    redirect.searchParams.set("code", code);
    if (decoded.state) redirect.searchParams.set("state", decoded.state);
    return res.redirect(302, redirect.href);
  });

  return router;
};
