import { NextResponse } from "next/server";
import { getPublicSiteSeoSettings } from "@/lib/siteSettings";
import {
  getPublishedPosts,
  getPublishedCategories,
  getPublishedServices,
  getPublishedCareers,
  getPublishedDynamicPages,
  fetchJson,
  buildPagesRoutes,
  buildServiceRoutes,
  buildCategoryArchiveRoutes,
  buildCareerRoutes,
  buildBlogPostRoutes,
  buildNewsPostRoutes,
  buildCategoryPostsRoutes,
  buildCustomUrlRoutes,
  applySitemapExclusions,
  normalizeSitemapSettings,
  mergeRoutes,
  formatUrlSetXml,
  createRoute,
  isNewsPost,
  isBlogPost,
} from "@/lib/sitemapData";

export const dynamic = "force-dynamic";

function xmlResponse(routes) {
  return new NextResponse(formatUrlSetXml(routes), {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}

export async function GET(request, context) {
  try {
    const params = await context.params;
    const rawId = params?.id || "";
    const cleanId = String(rawId).replace(/\.xml$/i, "").trim().toLowerCase();

    if (!cleanId) {
      return new NextResponse("Sitemap not found", { status: 404 });
    }

    const settings = await getPublicSiteSeoSettings();
    const smConfig = normalizeSitemapSettings(settings?.sitemapSettings);

    if (cleanId === "pages") {
      if (!smConfig.includePages) return new NextResponse("Sitemap disabled", { status: 404 });
      const [dynamicPages, projects] = await Promise.all([
        getPublishedDynamicPages(), fetchJson("/projects"),
      ]);
      const caseStudies = (Array.isArray(projects?.data) ? projects.data : [])
        .filter((project) => project?.isActive && /^[a-z0-9-]+$/.test(project.slug || ""))
        .map((project) => createRoute({
          path: "/case-studies/" + project.slug,
          lastModified: project.updatedAt || project.createdAt,
          changeFrequency: "monthly",
          priority: 0.8,
        }));
      const routes = applySitemapExclusions(
        mergeRoutes([
          ...buildPagesRoutes(dynamicPages),
          ...caseStudies,
          ...buildCustomUrlRoutes(smConfig.customUrls),
        ]),
        smConfig
      );
      return xmlResponse(routes);
    }

    if (cleanId === "services") {
      if (!smConfig.includeServices) return new NextResponse("Sitemap disabled", { status: 404 });
      const services = await getPublishedServices();
      return xmlResponse(applySitemapExclusions(buildServiceRoutes(services), smConfig));
    }

    if (cleanId === "categories") {
      if (!smConfig.includeCategories) return new NextResponse("Sitemap disabled", { status: 404 });
      const [allPosts, categories] = await Promise.all([
        getPublishedPosts(undefined, smConfig.excludedSlugs),
        getPublishedCategories(),
      ]);
      return xmlResponse(
        applySitemapExclusions(buildCategoryArchiveRoutes(allPosts, categories), smConfig)
      );
    }

    if (cleanId === "careers") {
      if (!smConfig.includeCareers) return new NextResponse("Sitemap disabled", { status: 404 });
      const careers = await getPublishedCareers();
      return xmlResponse(applySitemapExclusions(buildCareerRoutes(careers), smConfig));
    }

    if (cleanId === "news") {
      if (!smConfig.includeNews) return new NextResponse("Sitemap disabled", { status: 404 });
      const allPosts = await getPublishedPosts(undefined, smConfig.excludedSlugs);
      const newsPosts = allPosts.filter(isNewsPost);
      return xmlResponse(
        applySitemapExclusions(buildNewsPostRoutes(newsPosts, smConfig.excludedSlugs), smConfig),
        1800
      );
    }

    if (cleanId === "blog" || cleanId === "posts") {
      if (!smConfig.includeBlog) return new NextResponse("Sitemap disabled", { status: 404 });
      const allPosts = await getPublishedPosts(undefined, smConfig.excludedSlugs);
      const blogPosts = allPosts.filter(isBlogPost);
      return xmlResponse(
        applySitemapExclusions(buildBlogPostRoutes(blogPosts, smConfig.excludedSlugs), smConfig)
      );
    }

    if (cleanId === "all") {
      const [allPosts, categories, services, careers, dynamicPages] = await Promise.all([
        getPublishedPosts(undefined, smConfig.excludedSlugs),
        getPublishedCategories(),
        getPublishedServices(),
        getPublishedCareers(),
        getPublishedDynamicPages(),
      ]);

      const blogPosts = allPosts.filter(isBlogPost);
      const newsPosts = allPosts.filter(isNewsPost);

      const allRoutes = mergeRoutes([
        ...(smConfig.includePages ? buildPagesRoutes(dynamicPages) : []),
        ...(smConfig.includeServices ? buildServiceRoutes(services) : []),
        ...(smConfig.includeCareers ? buildCareerRoutes(careers) : []),
        ...(smConfig.includeCategories ? buildCategoryArchiveRoutes(allPosts, categories) : []),
        ...(smConfig.includeBlog ? buildBlogPostRoutes(blogPosts, smConfig.excludedSlugs) : []),
        ...(smConfig.includeNews ? buildNewsPostRoutes(newsPosts, smConfig.excludedSlugs) : []),
        ...buildCustomUrlRoutes(smConfig.customUrls),
      ]);

      return xmlResponse(applySitemapExclusions(allRoutes, smConfig));
    }

    if (!smConfig.includeCategorySubSitemaps) {
      return new NextResponse("Sitemap disabled", { status: 404 });
    }

    let categorySlug = cleanId;
    if (cleanId.startsWith("category-")) {
      categorySlug = cleanId.replace(/^category-/, "");
    } else if (cleanId.startsWith("blog-")) {
      categorySlug = cleanId.replace(/^blog-/, "");
    }

    const [categories, allPosts] = await Promise.all([
      getPublishedCategories(),
      getPublishedPosts(undefined, smConfig.excludedSlugs),
    ]);

    const matchingCategory = categories.find(
      (c) => c.slug?.toLowerCase() === categorySlug.toLowerCase()
    );

    const categoryPosts = allPosts.filter(
      (post) => post.category?.slug?.toLowerCase() === categorySlug.toLowerCase()
    );

    if (matchingCategory || categoryPosts.length > 0) {
      const postRoutes = buildCategoryPostsRoutes(
        categorySlug,
        allPosts,
        smConfig.excludedSlugs
      );

      const categoryLandingRoute = createRoute({
        path: `/category/${categorySlug}`,
        changeFrequency: "weekly",
        priority: 0.8,
        lastModified:
          postRoutes[0]?.lastModified ||
          matchingCategory?.updatedAt ||
          matchingCategory?.createdAt,
      });

      const finalRoutes = applySitemapExclusions(
        mergeRoutes([categoryLandingRoute, ...postRoutes]),
        smConfig
      );

      return xmlResponse(finalRoutes);
    }

    return new NextResponse(`Sitemap "${cleanId}" not found`, {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  } catch (error) {
    console.error(`[DYNAMIC_SITEMAP_ERROR]`, error);
    return new NextResponse("Internal Server Error generating sitemap", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
