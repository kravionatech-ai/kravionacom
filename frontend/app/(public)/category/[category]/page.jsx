import { reviewArticlePreview } from "@/lib/articlePreviews.mjs";
import CategoryWiseBlog from "@/components/Category/CategoryWiseBlog";
import BlogPushSubscribe from "@/components/Blog/BlogPushSubscribe";
import { JsonLd } from "@/components/JsonLd";
import { notFound } from "next/navigation";
import { canonicalUrl, defaultRobots } from "@/app/seoConfig.js";
import { API_URL } from "@/utils/api";
import { normalizePublicContact } from "@/lib/publicContact";

export const revalidate = 3600;
export const dynamicParams = true;

const KNOWN_CATEGORIES = [
  "ai-news",
  "ai-and-automation",
  "technical-seo",
  "mern-stack",
  "next-gen-web-development",
  "web-3-development",
  "blockchain",
  "devops-and-cloud",
  "technology-and-programming",
  "web-performance",
];

export async function generateStaticParams() {
  const slugs = new Set(KNOWN_CATEGORIES);
  try {
    const res = await fetch(`${API_URL}/categories`, {
      next: { revalidate: 3600, tags: ["categories"] },
      headers: { Accept: "application/json" },
    });
    if (res.ok) {
      const json = await res.json();
      const list = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
      for (const item of list) {
        if (item?.slug) slugs.add(item.slug);
      }
    }
  } catch {
    // Use known static fallback categories
  }
  return Array.from(slugs).map((category) => ({ category }));
}

async function getCategoryData(slug) {
  try {
    const [categoryResponse, postsResponse] = await Promise.all([
      fetch(`${API_URL}/category/${encodeURIComponent(slug)}`, {
        next: { revalidate: 3600, tags: ["categories", `category-${slug}`] },
        headers: { Accept: "application/json" },
      }),
      fetch(
        `${API_URL}/public/posts?category=${encodeURIComponent(slug)}&page=1&limit=50`,
        {
          next: { revalidate: 3600, tags: ["posts", "categories", `category-${slug}`] },
          headers: { Accept: "application/json" },
        },
      ),
    ]);
    const categoryJson = categoryResponse.ok
      ? await categoryResponse.json()
      : {};
    const postsJson = postsResponse.ok ? await postsResponse.json() : {};
    const returnedPosts = Array.isArray(postsJson?.posts) ? postsJson.posts : Array.isArray(postsJson?.data) ? postsJson.data : [];
    const categoryPosts = returnedPosts.filter((post) => {
      const categorySlug = post?.category?.slug;
      const categoryNameSlug = post?.category?.name
        ?.toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      return post?.slug && (categorySlug === slug || categoryNameSlug === slug);
    });

    const isExplicitNotFound = categoryResponse.status === 404;
    const formattedFallbackName = slug
      .replace(/-/g, " ")
      .replace(/\b\w/g, (l) => l.toUpperCase());
    const fallbackCategory =
      !categoryJson?.data && !isExplicitNotFound && KNOWN_CATEGORIES.includes(slug)
        ? { slug, name: formattedFallbackName, isFallback: true }
        : null;

    return {
      category: categoryJson?.data || fallbackCategory,
      posts: normalizePublicContact(categoryPosts.map(reviewArticlePreview)),
      pagination: postsJson?.pagination || null,
      explicitNotFound: isExplicitNotFound,
    };
  } catch {
    const formattedFallbackName = slug
      .replace(/-/g, " ")
      .replace(/\b\w/g, (l) => l.toUpperCase());
    return {
      category: KNOWN_CATEGORIES.includes(slug)
        ? { slug, name: formattedFallbackName, isFallback: true }
        : null,
      posts: [],
      pagination: null,
      explicitNotFound: false,
    };
  }
}

const CATEGORY_OG_MAP = {
  "ai-news": "/images/studio/launch.webp",
  "ai-and-automation": "/images/studio/ai-automation.webp",
  "mern-stack": "/images/studio/mern-stack-development.webp",
  "technical-seo": "/images/studio/technical-seo.webp",
  "web-performance": "/images/studio/web-performance-optimization.webp",
  "devops-and-cloud": "/images/studio/backend-architecture.webp",
  blockchain: "/images/studio/database-architecture.webp",
  "technology-and-programming": "/images/studio/full-stack-development.webp",
  "web-3-development": "/images/studio/web-app-development.webp",
  "next-gen-web-development": "/images/studio/nextjs-development.webp",
};

export async function generateMetadata({ params }) {
  const { category } = await params;
  const { category: categoryData } = await getCategoryData(category);
  const ogImage =
    categoryData?.ogImage ||
    CATEGORY_OG_MAP[category] ||
    "/images/studio/studio.webp";

  if (!categoryData) notFound();

  const formattedTitle = category
    .replace(/-/g, " ")
    .replace(/\b\w/g, (l) => l.toUpperCase());

  const rawTitle = categoryData?.metaTitle || `${formattedTitle} Articles & Guides`;
  const title = /kraviona/i.test(rawTitle) ? rawTitle : `${rawTitle} | Kraviona`;
  const description =
    categoryData?.metaDescription ||
    categoryData?.description ||
    `Read the latest insights, tutorials, and expert case studies about ${formattedTitle} from the engineering team at Kraviona Tech Solutions.`;

  return {
    title: { absolute: title },
    description,
    keywords: [
      `${formattedTitle} articles`,
      `${formattedTitle} tutorials`,
      `${formattedTitle} insights`,
      "Kraviona Blog",
      "Tech Articles India",
    ],
    authors: [{ name: "Kraviona Team", url: canonicalUrl("/") }],
    alternates: { canonical: canonicalUrl(`/category/${category}`) },
    openGraph: {
      title,
      description,
      url: canonicalUrl(`/category/${category}`),
      siteName: "Kraviona Tech Solutions",
      type: "website",
      locale: "en_IN",
      images: [
        {
          url: ogImage,
          alt: `${formattedTitle} – Kraviona Blog`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      site: "@KravionaTech",
      creator: "@KravionaTech",
      title,
      description,
      images: [ogImage],
    },
    robots: defaultRobots,
  };
}

const CategoryPage = async ({ params }) => {
  const { category } = await params;
  const {
    category: categoryData,
    posts,
    pagination,
  } = await getCategoryData(category);

  if (!categoryData) notFound();

  const formattedTitle = category
    .replace(/-/g, " ")
    .replace(/\b\w/g, (l) => l.toUpperCase());

  const pageUrl = canonicalUrl(`/category/${category}`);
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://www.kraviona.com",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Categories",
        item: "https://www.kraviona.com/category",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: formattedTitle,
        item: pageUrl,
      },
    ],
  };

  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${pageUrl}#webpage`,
    url: pageUrl,
    name: categoryData?.metaTitle || `${formattedTitle} Articles and Guides`,
    description:
      categoryData?.metaDescription ||
      categoryData?.description ||
      `Latest articles about ${formattedTitle} from Kraviona.`,
    isPartOf: { "@id": "https://www.kraviona.com/#website" },
    breadcrumb: breadcrumbSchema,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: posts.length,
      itemListElement: posts.map((post, index) => {
        const cat = post.category?.slug || (post.contentType === "news" ? "news" : category);
        return {
          "@type": "ListItem",
          position: index + 1,
          url: canonicalUrl(`/${cat}/${post.slug}`),
          name: post.title,
        };
      }),
    },
  };

  return (
    <div className="min-h-screen bg-[#F5F7F8]">
      <JsonLd data={[breadcrumbSchema, collectionSchema]} />
      <CategoryWiseBlog
        category={category}
        initialPosts={posts}
        initialPagination={pagination}
      />
      <BlogPushSubscribe />
    </div>
  );
};

export default CategoryPage;
