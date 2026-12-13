import { DEFAULT_ROBOTS_TXT, getPublicSiteSeoSettings } from "@/lib/siteSettings";

export const dynamic = "force-dynamic";
export const revalidate = 300;

export async function GET() {
  const settings = await getPublicSiteSeoSettings();
  const body =
    settings?.robotsOverride && settings.robotsOverride.trim()
      ? settings.robotsOverride.trim()
      : DEFAULT_ROBOTS_TXT;

  return new Response(`${body}\n`, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
    },
  });
}