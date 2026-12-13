import { NextResponse } from "next/server";
import { getPublicSiteSeoSettings } from "@/lib/siteSettings";
import {
  BASE_URL,
  getPublishedCategories,
  getPublishedCareers,
  getPublishedPosts,
  getNewestIsoDate,
  formatSitemapIndexXml,
  isNewsPost,
  isBlogPost,
  normalizeSitemapSettings,
} from "@/lib/sitemapData";

export const dynamic = "force-dynamic";
export const revalidate = 300;

export async function GET() {
  try {
    const settings = await getPublicSiteSeoSettings();
    const smConfig = normalizeSitemapSettings(settings?.sitemapSettings);

    const [categories, careers, allPosts] = await Promise.all([
      smConfig.includeCategories || smConfig.includeCategorySubSitemaps
        ? getPublishedCategories()
        : Promise.resolve([]),
      smConfig.includeCareers ? getPublishedCareers() : Promise.resolve([]),
      smConfig.includeBlog || smConfig.includeNews || smConfig.includeCategorySubSitemaps
        ? getPublishedPosts(undefined, smConfig.excludedSlugs)
        : Promise.resolve([]),
    ]);

    const blogPosts = allPosts.filter(isBlogPost);
    const newsPosts = allPosts.filter(isNewsPost);

    const blogLastmod = getNewestIsoDate(
      ...blogPosts.map((p) => p.updatedAt || p.publishedAt || p.createdAt)
    );
    const newsLastmod = getNewestIsoDate(
      ...newsPosts.map((p) => p.updatedAt || p.publishedAt || p.createdAt)
    );
    const categoriesLastmod = getNewestIsoDate(
      ...categories.map((c) => c.updatedAt || c.createdAt)
    );

    const categoryPostMap = new Map();
    allPosts.forEach((post) => {
      const slug = post.category?.slug;
      if (!slug) return;
      if (!categoryPostMap.has(slug)) {
        categoryPostMap.set(slug, []);
      }
      categoryPostMap.get(slug).push(post);
    });

    const sitemaps = [];
    if (smConfig.includePages) {
      sitemaps.push({
        url: `${BASE_URL}/sitemap/pages.xml`,
        lastModified: new Date().toISOString(),
      });
    }
    if (smConfig.includeServices) {
      sitemaps.push({
        url: `${BASE_URL}/sitemap/services.xml`,
        lastModified: new Date().toISOString(),
      });
    }
    if (smConfig.includeCategories) {
      sitemaps.push({
        url: `${BASE_URL}/sitemap/categories.xml`,
        lastModified: categoriesLastmod || new Date().toISOString(),
      });
    }
    if (smConfig.includeCareers && careers.length > 0) {
      sitemaps.push({
        url: `${BASE_URL}/sitemap/careers.xml`,
        lastModified:
          getNewestIsoDate(
            ...careers.map((c) => c.updatedAt || c.publishedAt || c.createdAt)
          ) || new Date().toISOString(),
      });
    }
    if (smConfig.includeNews) {
      sitemaps.push({
        url: `${BASE_URL}/sitemap/news.xml`,
        lastModified: newsLastmod || new Date().toISOString(),
      });
    }
    if (smConfig.includeBlog) {
      sitemaps.push({
        url: `${BASE_URL}/sitemap/blog.xml`,
        lastModified: blogLastmod || new Date().toISOString(),
      });
    }

    if (smConfig.includeCategorySubSitemaps) {
      for (const [catSlug, catPosts] of categoryPostMap.entries()) {
        const latestPostMod = getNewestIsoDate(
          ...catPosts.map((p) => p.updatedAt || p.publishedAt || p.createdAt)
        );
        sitemaps.push({
          url: `${BASE_URL}/sitemap/category-${catSlug}.xml`,
          lastModified: latestPostMod || new Date().toISOString(),
        });
      }
    }

    const xml = formatSitemapIndexXml(sitemaps);

    return new NextResponse(xml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
      },
    });
  } catch (error) {
    console.error("[SITEMAP_INDEX_ERROR]", error);
    return new NextResponse(
      `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></sitemapindex>`,
      {
        status: 500,
        headers: { "Content-Type": "application/xml; charset=utf-8" },
      }
    );
  }
}