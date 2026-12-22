import { DEFAULT_ROBOTS_TXT, getPublicSiteSeoSettings } from "@/lib/siteSettings";
import { resolveRobotsTxt } from "@/lib/robotsPolicy.mjs";

export const dynamic = "force-dynamic";

export async function GET() {
  const settings = await getPublicSiteSeoSettings();
  const body = resolveRobotsTxt(settings?.robotsOverride, DEFAULT_ROBOTS_TXT);

  return new Response(`${body}\n`, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=0, must-revalidate",
    },
  });
}
