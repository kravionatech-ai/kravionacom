import { DEFAULT_ROBOTS_TXT, getPublicSiteSeoSettings } from "@/lib/siteSettings";
import { normalizeSiteUrl } from "@/app/seoConfig.js";

export const dynamic = "force-dynamic";
export const revalidate = 300;

export async function GET() {
  const settings = await getPublicSiteSeoSettings();
  const rawBody =
    settings?.robotsOverride && settings.robotsOverride.trim()
      ? settings.robotsOverride.trim()
      : DEFAULT_ROBOTS_TXT;
  const body = normalizeSiteUrl(rawBody);

  return new Response(`${body}\n`, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
    },
  });
}