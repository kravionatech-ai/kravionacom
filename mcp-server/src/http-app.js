import { timingSafeEqual } from "node:crypto";
import express from "express";
import {
  createOAuthMetadata,
  getOAuthProtectedResourceMetadataUrl,
  mcpAuthRouter,
} from "@modelcontextprotocol/sdk/server/auth/router.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { KravionaBlogApiClient } from "./api-client.js";
import { config } from "./config.js";
import {
  createOAuthLoginRouter,
  KravionaStatelessOAuthProvider,
  OAUTH_SCOPES,
} from "./oauth.js";
import { createBlogMcpServer } from "./server.js";

const ALLOWED_ROLES = new Set(["super_admin", "admin", "editor"]);

const jsonRpcError = (res, status, message) =>
  res.status(status).json({
    jsonrpc: "2.0",
    error: {
      code: status === 401 ? -32001 : status === 405 ? -32000 : -32603,
      message,
    },
    id: null,
  });

const readBearerToken = (req) => {
  const header = String(req.headers.authorization || "");
  return header.startsWith("Bearer ") ? header.slice(7).trim() : "";
};

const safeEquals = (expected, supplied) => {
  if (!expected || !supplied) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(supplied);
  return a.length === b.length && timingSafeEqual(a, b);
};

export const createHttpApp = (options = {}) => {
  const app = express();
  app.set("trust proxy", true);
  app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Content-Type, Authorization, x-api-key, x-kraviona-token, mcp-session-id, mcp-protocol-version",
    );
    res.setHeader("Access-Control-Expose-Headers", "WWW-Authenticate, mcp-session-id");
    if (req.method === "OPTIONS") return res.status(204).end();
    return next();
  });
  app.use(express.json({ limit: "4mb" }));

  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const apiBaseUrl = options.apiBaseUrl || config.apiBaseUrl;
  const httpApiKey = options.httpApiKey ?? config.httpApiKey;
  const oauthPublicUrl = String(
    options.oauthPublicUrl ?? config.oauth.publicUrl ?? "",
  )
    .trim()
    .replace(/\/+$/, "");

  const oauthEnabled = Boolean(oauthPublicUrl);
  let protectedResourceMetadataUrl = "";
  let rootProtectedResourceMetadataUrl = "";

  if (oauthEnabled) {
    const publicUrlObj = new URL(oauthPublicUrl);
    const resourceServerUrl = new URL(`${oauthPublicUrl}/mcp`);
    const oauthProvider = new KravionaStatelessOAuthProvider({
      publicUrl: oauthPublicUrl,
      apiBaseUrl,
      fetchImpl,
    });
    const proxyAwareRateLimit = { validate: false };

    const baseOAuthMetadata = createOAuthMetadata({
      provider: oauthProvider,
      issuerUrl: publicUrlObj,
      baseUrl: publicUrlObj,
      scopesSupported: [...OAUTH_SCOPES],
    });

    // Advertise CIMD support before mcpAuthRouter's default metadata handler
    app.get("/.well-known/oauth-authorization-server", (_req, res) => {
      res.status(200).json({
        ...baseOAuthMetadata,
        client_id_metadata_document_supported: true,
      });
    });

    app.use(createOAuthLoginRouter({ apiBaseUrl, fetchImpl }));
    app.use(
      mcpAuthRouter({
        provider: oauthProvider,
        issuerUrl: publicUrlObj,
        baseUrl: publicUrlObj,
        resourceServerUrl,
        scopesSupported: [...OAUTH_SCOPES],
        resourceName: "Kraviona Blog MCP",
        authorizationOptions: { rateLimit: proxyAwareRateLimit },
        tokenOptions: { rateLimit: proxyAwareRateLimit },
        clientRegistrationOptions: { rateLimit: proxyAwareRateLimit },
        revocationOptions: { rateLimit: proxyAwareRateLimit },
      }),
    );

    protectedResourceMetadataUrl =
      getOAuthProtectedResourceMetadataUrl(resourceServerUrl);
    rootProtectedResourceMetadataUrl = `${oauthPublicUrl}/.well-known/oauth-protected-resource`;

    app.get("/.well-known/oauth-protected-resource", (_req, res) => {
      res.json({
        resource: publicUrlObj.href.replace(/\/$/, ""),
        authorization_servers: [publicUrlObj.href],
        scopes_supported: [...OAUTH_SCOPES],
        resource_name: "Kraviona Blog MCP",
      });
    });
  }

  app.get("/", (_req, res) => {
    res.json({
      success: true,
      service: config.name,
      version: config.version,
      scope: "blog-posts-only",
      transport: "streamable-http",
      mode: "stateless",
      endpoint: "/mcp",
      authentication: oauthEnabled
        ? "oauth-2.1"
        : httpApiKey
          ? "api-key-or-bearer-jwt"
          : "bearer-jwt",
    });
  });

  app.get("/health", async (_req, res) => {
    try {
      const client = new KravionaBlogApiClient({ apiBaseUrl, fetchImpl });
      const categories = await client.listBlogCategories();
      res.json({
        success: true,
        status: "ok",
        service: config.name,
        version: config.version,
        backendApiUrl: apiBaseUrl,
        blogCategoriesReachable: categories.length,
        oauthEnabled,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      res.status(503).json({
        success: false,
        status: "degraded",
        service: config.name,
        backendApiUrl: apiBaseUrl,
        error: error.message,
        timestamp: new Date().toISOString(),
      });
    }
  });

  app.post("/api/mcp/login", async (req, res) => {
    try {
      const { identifier, password } = req.body || {};
      if (!identifier || !password) {
        return res.status(400).json({
          success: false,
          message: "identifier and password are required",
        });
      }
      const client = new KravionaBlogApiClient({ apiBaseUrl, fetchImpl });
      const accessToken = await client.loginWithCredentials(identifier, password);
      return res.json({
        success: true,
        message: "Kraviona Blog MCP login successful",
        accessToken,
        mcpUrl: `${oauthPublicUrl || "https://mcp.kraviona.com"}/mcp`,
      });
    } catch (error) {
      return res.status(error.status || 401).json({
        success: false,
        message: error.message || "Authentication failed",
      });
    }
  });

  const authenticateMcpRequest = (isRootPath = false) => async (req, res, next) => {
    const metadataUrl = isRootPath
      ? rootProtectedResourceMetadataUrl || protectedResourceMetadataUrl
      : protectedResourceMetadataUrl;
    const bearer = readBearerToken(req);
    const apiKeyHeader = String(req.headers["x-api-key"] || "").trim();
    const suppliedKey = apiKeyHeader || bearer;

    if (httpApiKey && safeEquals(httpApiKey, suppliedKey)) {
      const overrideToken = String(req.headers["x-kraviona-token"] || "").trim();
      req.blogApiClient = new KravionaBlogApiClient({
        apiBaseUrl,
        fetchImpl,
        ...(overrideToken ? { token: overrideToken } : {}),
      });
      return next();
    }

    if (bearer) {
      try {
        const client = new KravionaBlogApiClient({
          apiBaseUrl,
          fetchImpl,
          token: bearer,
        });
        const me = await client.whoami();
        const user = me?.user || me?.data || me;
        const role = String(user?.role || "").toLowerCase();
        if (!user || user.isActive === false || !ALLOWED_ROLES.has(role)) {
          return jsonRpcError(
            res,
            403,
            "Forbidden: active editor, admin, or super_admin role required.",
          );
        }
        req.blogApiClient = client;
        return next();
      } catch (error) {
        if (metadataUrl) {
          res.setHeader(
            "WWW-Authenticate",
            `Bearer error="invalid_token", resource_metadata="${metadataUrl}"`,
          );
        } else {
          res.setHeader("WWW-Authenticate", 'Bearer realm="Kraviona Blog MCP"');
        }
        return jsonRpcError(
          res,
          401,
          error?.message || "Invalid or expired Kraviona JWT token.",
        );
      }
    }

    if (metadataUrl) {
      res.setHeader(
        "WWW-Authenticate",
        `Bearer resource_metadata="${metadataUrl}"`,
      );
    } else {
      res.setHeader("WWW-Authenticate", 'Bearer realm="Kraviona Blog MCP"');
    }
    return jsonRpcError(
      res,
      401,
      "Unauthorized: Sign in with OAuth 2.1 (Claude connector) or provide Authorization: Bearer <Kraviona JWT>.",
    );
  };

  const handleMcpPost = async (req, res) => {
    const server = createBlogMcpServer(req.blogApiClient);
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });

    let cleanedUp = false;
    const cleanup = async () => {
      if (cleanedUp) return;
      cleanedUp = true;
      await transport.close().catch(() => {});
      await server.close().catch(() => {});
    };

    res.once("close", () => {
      void cleanup();
    });

    try {
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (error) {
      console.error("[kraviona-blog-mcp] HTTP request failed:", error);
      if (!res.headersSent) {
        jsonRpcError(res, 500, "Internal server error");
      }
    } finally {
      if (res.writableEnded) {
        await cleanup();
      }
    }
  };

  // Support both /mcp AND / (for clients configured with https://mcp.kraviona.com directly)
  app.post("/", authenticateMcpRequest(true), handleMcpPost);
  app.post("/mcp", authenticateMcpRequest(false), handleMcpPost);

  app.all("/mcp", authenticateMcpRequest(false), (_req, res) => {
    res.setHeader("Allow", "POST");
    return jsonRpcError(
      res,
      405,
      "Method not allowed. Use POST /mcp in stateless Streamable HTTP mode.",
    );
  });

  return app;
};
