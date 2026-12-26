import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";


const DEFAULT_SECRET = process.env.REVALIDATION_SECRET;

export async function POST(request) {
  try {
    let body = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const { searchParams } = new URL(request.url);
    const secret =
      request.headers.get("x-revalidate-secret") ||
      searchParams.get("secret") ||
      body.secret;

    if (!secret || secret !== DEFAULT_SECRET) {
      return NextResponse.json(
        { success: false, message: "Invalid or missing revalidation secret token" },
        { status: 401 }
      );
    }

    const revalidated = {
      paths: [],
      tags: [],
    };

    // 1. Process Path Revalidations
    const rawPaths = body.paths || (body.path ? [body.path] : searchParams.getAll("path"));
    const paths = Array.isArray(rawPaths) ? rawPaths : [rawPaths];

    for (const p of paths) {
      if (typeof p === "string" && p.trim()) {
        const cleanPath = p.trim();
        try {
          revalidatePath(cleanPath);
          if (cleanPath === "/") {
            revalidatePath("/", "layout");
          }
          revalidated.paths.push(cleanPath);
        } catch (err) {
          console.error(`[REVALIDATE_PATH_ERROR] Failed to revalidate ${cleanPath}:`, err?.message);
        }
      }
    }

    // 2. Process Tag Revalidations
    const rawTags = body.tags || (body.tag ? [body.tag] : searchParams.getAll("tag"));
    const tags = Array.isArray(rawTags) ? rawTags : [rawTags];

    for (const t of tags) {
      if (typeof t === "string" && t.trim()) {
        const cleanTag = t.trim();
        try {
          revalidateTag(cleanTag, { expire: 0 });
          if (cleanTag === "redirects") {
            globalThis.__kravionaRedirectCache = null;
          }
          revalidated.tags.push(cleanTag);
        } catch (err) {
          console.error(`[REVALIDATE_TAG_ERROR] Failed to revalidate tag ${cleanTag}:`, err?.message);
        }
      }
    }

    // 3. Process Layout & Automatic Sitemap / Crawler Invalidation
    if (
      body.revalidateLayout ||
      tags.some((t) => t === "site-settings" || t === "code-injection")
    ) {
      try {
        revalidatePath("/", "layout");
        if (!revalidated.paths.includes("/")) {
          revalidated.paths.push("/");
        }
      } catch (err) {
        console.error("[REVALIDATE_LAYOUT_ERROR]", err?.message);
      }
    }

    if (body.revalidateSitemap || body.revalidateAll || paths.some((p) => typeof p === "string" && (p.includes("/blog") || p.includes("/news") || p.includes("/category") || p.includes("/services") || p.includes("/instant-website")))) {
      try {
        const crawlerPaths = [
          "/sitemap.xml",
          "/sitemap_index.xml",
          "/sitemap/pages.xml",
          "/sitemap/services.xml",
          "/sitemap/categories.xml",
          "/sitemap/careers.xml",
          "/sitemap/news.xml",
          "/sitemap/blog.xml",
          "/sitemap/all.xml",
          "/category",
          "/authors/amar-kumar",
          "/rss.xml",
          "/robots.txt",
          "/llms.txt",
          "/ai.txt",
          "/ads.txt",
        ];
        crawlerPaths.forEach((cp) => revalidatePath(cp));
        revalidatePath("/sitemap/[id]", "page");
        revalidated.paths.push(...crawlerPaths);
      } catch (err) {
        console.error("[REVALIDATE_SITEMAP_ERROR]", err?.message);
      }
    }

    return NextResponse.json({
      success: true,
      message: "Cache revalidated successfully",
      timestamp: new Date().toISOString(),
      revalidated,
    });
  } catch (error) {
    console.error("[REVALIDATE_ENDPOINT_ERROR]", error);
    return NextResponse.json(
      { success: false, message: error.message || "Internal server error during revalidation" },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  return POST(request);
}
