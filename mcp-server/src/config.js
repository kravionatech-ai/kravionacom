import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const srcDir = path.dirname(fileURLToPath(import.meta.url));
export const MCP_ROOT_DIR = path.resolve(srcDir, "..");

dotenv.config({ path: path.join(MCP_ROOT_DIR, "../backend/.env"), quiet: true });
dotenv.config({ path: path.join(MCP_ROOT_DIR, ".env"), override: true, quiet: true });

const booleanFromEnv = (name, fallback) => {
  const value = process.env[name];
  if (value === undefined || value === "") return fallback;
  return ["1", "true", "yes", "on"].includes(String(value).trim().toLowerCase());
};

const integerFromEnv = (name, fallback, min, max) => {
  const parsed = Number.parseInt(process.env[name] || "", 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
};

export const normalizeApiBaseUrl = (raw) => {
  const cleaned = String(raw || "https://api.kraviona.com/api/v1")
    .trim()
    .replace(/\/+$/, "");
  if (cleaned.endsWith("/api/v1")) return cleaned;
  if (cleaned.endsWith("/api")) return `${cleaned}/v1`;
  return `${cleaned}/api/v1`;
};

export const normalizeSiteUrl = (raw) =>
  String(raw || "https://www.kraviona.com")
    .trim()
    .replace(/\/+$/, "");

const hostProvidedPort = process.env.PORT;

const normalizePublicUrl = (raw) =>
  String(raw || "").trim().replace(/\/+$/, "");

const vercelHostname =
  process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
const inferredPublicUrl = normalizePublicUrl(
  process.env.MCP_PUBLIC_URL ||
    (vercelHostname ? `https://${vercelHostname}` : "") ||
    (process.env.VERCEL ? "https://mcp.kraviona.com" : ""),
);

export const config = Object.freeze({
  name: "kraviona-blog-mcp",
  version: "1.0.0",
  apiBaseUrl: normalizeApiBaseUrl(
    process.env.KRAVIONA_API_URL ||
      process.env.BACKEND_URL ||
      process.env.NEXT_PUBLIC_BACKEND_URI,
  ),
  siteUrl: normalizeSiteUrl(process.env.KRAVIONA_SITE_URL),
  token: String(process.env.KRAVIONA_MCP_TOKEN || "").trim(),
  identifier: String(process.env.KRAVIONA_IDENTIFIER || "").trim(),
  password: String(process.env.KRAVIONA_PASSWORD || ""),
  sessionFile:
    process.env.MCP_ADMIN_SESSION_FILE ||
    path.join(MCP_ROOT_DIR, ".admin-session"),
  transport: String(
    process.env.MCP_TRANSPORT ||
      (hostProvidedPort ? "streamable-http" : "stdio"),
  )
    .trim()
    .toLowerCase(),
  port: integerFromEnv(
    "MCP_PORT",
    integerFromEnv("PORT", 5002, 1, 65_535),
    1,
    65_535,
  ),
  httpApiKey: String(process.env.MCP_HTTP_API_KEY || "").trim(),
  oauth: Object.freeze({
    enabled: Boolean(inferredPublicUrl),
    publicUrl: inferredPublicUrl,
    resourceUrl: inferredPublicUrl ? `${inferredPublicUrl}/mcp` : "",
    redirectUris: Object.freeze(
      (process.env.MCP_OAUTH_REDIRECT_URIS ||
        "https://claude.ai/api/mcp/auth_callback,https://claude.com/api/mcp/auth_callback")
        .split(",")
        .map((u) => u.trim().replace(/\/+$/, ""))
        .filter(Boolean),
    ),
    accessTokenTtlSeconds: integerFromEnv(
      "MCP_OAUTH_ACCESS_TOKEN_SECONDS",
      3600,
      300,
      86400,
    ),
  }),
  readOnly: booleanFromEnv("MCP_READ_ONLY", false),
  allowDeletes: booleanFromEnv("MCP_ALLOW_DELETES", true),
  timeoutMs: integerFromEnv("KRAVIONA_API_TIMEOUT_MS", 15_000, 1_000, 60_000),
});

export const assertWriteAllowed = (operation = "modify blog posts") => {
  if (config.readOnly) {
    throw new Error(
      `Cannot ${operation}: blog MCP server is running with MCP_READ_ONLY=true.`,
    );
  }
};

export const assertDeleteAllowed = () => {
  assertWriteAllowed("delete blog posts");
  if (!config.allowDeletes) {
    throw new Error(
      "Blog deletion is disabled (MCP_ALLOW_DELETES=false). Set MCP_ALLOW_DELETES=true to enable deletion.",
    );
  }
};
