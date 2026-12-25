const TRUSTED_CRAWLERS = [
  "googlebot",
  "google-inspectiontool",
  "googleother",
  "google-read-aloud",
  "google-safety",
  "feedfetcher-google",
  "googleproducer",
  "apis-google",
  "storebot-google",
  "chrome-lighthouse",
  "adsbot-google",
  "bingbot",
  "bingpreview",
  "applebot",
  "duckduckbot",
  "gptbot",
  "claudebot",
  "perplexitybot",
  "google-extended",
  "w3c_validator",
  "validator.nu",
];

const READ_ONLY_CRAWLER_SIGNATURE =
  /(?:^|[^a-z0-9_-])(?:mediapartners-google|google-display-ads-bot|oai-searchbot|claude-searchbot)(?=$|[^a-z0-9_-])/i;

const TRUSTED_LINK_PREVIEWS = [
  "facebookexternalhit",
  "facebot",
  "twitterbot",
  "linkedinbot",
  "slackbot",
  "discordbot",
  "whatsapp",
  "telegrambot",
];

const BLOCKED_AUTOMATION = [
  "ahrefsbot",
  "amazonbot",
  "archive.org_bot",
  "bytespider",
  "cohere-ai",
  "dataforseobot",
  "diffbot",
  "dotbot",
  "imagesiftbot",
  "magpie-crawler",
  "mj12bot",
  "omgilibot",
  "petalbot",
  "semrushbot",
  "serpstatbot",
  "yandexbot",
  "youbot",
  "aiohttp",
  "axios/",
  "curl/",
  "got/",
  "go-http-client",
  "httpclient",
  "java/",
  "libwww-perl",
  "node-fetch",
  "okhttp",
  "python-requests",
  "python-urllib",
  "scrapy",
  "wget/",
  "headlesschrome",
  "phantomjs",
  "playwright",
  "puppeteer",
  "selenium",
  "sqlmap",
  "nikto",
  "nuclei",
  "masscan",
  "zgrab",
  "gobuster",
  "dirbuster",
  "feroxbuster",
];

const GENERIC_BOT_SIGNATURE = /(?:bot|crawler|spider|scraper|slurp)/i;
const ALLOWED_METHODS = new Set(["GET", "HEAD", "OPTIONS", "POST"]);
const PUBLIC_INFRASTRUCTURE_PATHS = [
  "/api/",
  "/_next/",
  "/_vercel/",
  "/favicon.ico",
  "/robots.txt",
  "/sitemap.xml",
  "/sitemap/",
  "/feed",
  "/rss",
  "/images/",
  "/full-logo.webp",
  "/full-logo-light.webp",
  "/full-logo.png",
  "/logo.png",
  "/icon.png",
  "/amar.jpeg",
  "/site.webmanifest",
  "/llms.txt",
  "/ai.txt",
];

const STATIC_ASSET_REGEX =
  /\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|pdf|txt|xml|webmanifest|woff2?|ttf|eot)$/i;

const SENSITIVE_PATH_PATTERN =
  /(?:^|\/)(?:\.env|\.git|\.svn|\.hg|wp-admin|wp-login\.php|xmlrpc\.php|phpmyadmin|adminer(?:\.php)?|server-status|actuator|vendor\/phpunit|cgi-bin|config(?:\.json|\.ya?ml|\.php)?|backup(?:\.zip|\.sql)?|database(?:\.sql|\.sqlite)?)(?:\/|$)/i;
const ATTACK_PAYLOAD_PATTERN =
  /(?:\.\.\/|\.\.\\|%2e%2e(?:%2f|%5c)|<script\b|%3cscript\b|\bunion(?:\s|%20)+select\b|\bsleep\s*\(|\bbenchmark\s*\(|\/etc\/passwd|%2fetc%2fpasswd|\$\{jndi:|php:\/\/|file:\/\/)/i;

const containsAny = (value, signatures) =>
  signatures.some((signature) => value.includes(signature));

export const isInfrastructurePath = (pathname) =>
  PUBLIC_INFRASTRUCTURE_PATHS.some((path) => pathname.startsWith(path)) ||
  STATIC_ASSET_REGEX.test(pathname);

/**
 * Only trust x-cf-verified-bot when origin trust is explicitly enabled, Cloudflare
 * proxying markers are present, and any configured origin secret matches so attackers
 * cannot spoof verified-bot status directly against the origin or unstripped headers.
 */
export function resolveVerifiedBotFlag({
  verifiedBotHeader = "",
  cfRay = "",
  originSecretHeader = "",
  expectedOriginSecret = "",
  trustCfHeader = false,
} = {}) {
  if (!trustCfHeader || !cfRay) return false;
  if (expectedOriginSecret && originSecretHeader !== expectedOriginSecret) {
    return false;
  }
  const normalized = String(verifiedBotHeader).trim().toLowerCase();
  return normalized === "true" || normalized === "1";
}

export function classifyPublicRequest({
  pathname,
  search = "",
  method = "GET",
  userAgent = "",
  verifiedBot = false,
}) {
  if (isInfrastructurePath(pathname)) return null;

  const normalizedMethod = method.toUpperCase();
  if (!ALLOWED_METHODS.has(normalizedMethod)) {
    return { status: 405, message: "Method Not Allowed", reason: "method" };
  }

  const requestTarget = `${pathname}${search}`;
  if (
    SENSITIVE_PATH_PATTERN.test(pathname) ||
    ATTACK_PAYLOAD_PATTERN.test(requestTarget)
  ) {
    return { status: 404, message: "Not Found", reason: "attack-pattern" };
  }

  // Prefer cryptographic/IP-verified bot status forwarded by Cloudflare edge (cf.client.bot)
  // rather than relying solely on spoofable User-Agent strings.
  if (verifiedBot) return null;

  const normalizedAgent = userAgent.trim().toLowerCase();
  const isReadMethod = normalizedMethod === "GET" || normalizedMethod === "HEAD";
  if (isReadMethod && READ_ONLY_CRAWLER_SIGNATURE.test(normalizedAgent)) {
    return null;
  }
  const isTrustedCrawler = containsAny(normalizedAgent, TRUSTED_CRAWLERS);
  const isTrustedPreview = containsAny(normalizedAgent, TRUSTED_LINK_PREVIEWS);
  if (isTrustedCrawler || isTrustedPreview) return null;

  // Never 403 public GET/HEAD reads solely on generic "bot|crawler" keywords or blank User-Agent.
  const isExplicitlyBlocked = containsAny(normalizedAgent, BLOCKED_AUTOMATION);
  const isNonReadAutomation =
    !isReadMethod &&
    (!normalizedAgent || GENERIC_BOT_SIGNATURE.test(normalizedAgent));
  const isBlockedAutomation = isExplicitlyBlocked || isNonReadAutomation;

  return isBlockedAutomation
    ? { status: 403, message: "Forbidden", reason: "automation" }
    : null;
}
