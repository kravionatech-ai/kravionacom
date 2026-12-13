import { DEFAULT_ADS_TXT, getPublicSiteSeoSettings } from "@/lib/siteSettings";

export const dynamic = "force-dynamic";
export const revalidate = 300;

export async function GET() {
  const settings = await getPublicSiteSeoSettings();
  const body =
    settings?.adsTxtContent && settings.adsTxtContent.trim()
      ? settings.adsTxtContent.trim()
      : DEFAULT_ADS_TXT;

  return new Response(`${body}\n`, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
    },
  });
}