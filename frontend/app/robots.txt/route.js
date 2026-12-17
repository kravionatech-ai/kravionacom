import { DEFAULT_ROBOTS_TXT, getPublicSiteSeoSettings } from "@/lib/siteSettings";
import { normalizeSiteUrl, SITE_URL } from "@/app/seoConfig.js";

export const dynamic = "force-dynamic";

export async function GET() {
  const settings = await getPublicSiteSeoSettings();
  const rawBody =
    settings?.robotsOverride && settings.robotsOverride.trim()
      ? settings.robotsOverride.trim()
      : DEFAULT_ROBOTS_TXT;
  const normalized = normalizeSiteUrl(rawBody);
  const mainSitemap = `${SITE_URL}/sitemap.xml`;
  const hasMainSitemap = normalized.split(/\r?\n/).some((line) => {
    const directive = line.split("#", 1)[0].match(/^\s*sitemap\s*:\s*(\S+)\s*$/i);
    return directive?.[1] === mainSitemap;
  });
  const body = hasMainSitemap ? normalized : `${normalized}\n\nSitemap: ${mainSitemap}`;

  return new Response(`${body}\n`, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
