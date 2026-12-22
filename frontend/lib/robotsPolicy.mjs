import { normalizeSiteUrl, SITE_URL } from "../app/seoConfig.js";

/**
 * Resolves the robots.txt body for www.kraviona.com while ignoring overrides
 * copied from sibling news.kraviona.com properties.
 */
export function resolveRobotsTxt(robotsOverride, defaultRobotsTxt) {
  const raw = typeof robotsOverride === "string" ? robotsOverride.trim() : "";
  const isForeignNewsOverride =
    Boolean(raw) &&
    (/https?:\/\/news\.kraviona\.com\b/i.test(raw) || /^\s*Allow:\s*\/api\/cover\b/im.test(raw));

  const source = raw && !isForeignNewsOverride ? raw : String(defaultRobotsTxt || "").trim();
  const normalized = normalizeSiteUrl(source);
  const mainSitemap = `${SITE_URL}/sitemap.xml`;
  const hasMainSitemap = normalized.split(/\r?\n/).some((line) => {
    const directive = line.split("#", 1)[0].match(/^\s*sitemap\s*:\s*(\S+)\s*$/i);
    return directive?.[1] === mainSitemap;
  });

  return hasMainSitemap ? normalized : `${normalized}\n\nSitemap: ${mainSitemap}`;
}
