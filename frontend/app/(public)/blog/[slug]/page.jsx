import { notFound, permanentRedirect } from "next/navigation";
import { API_URL } from "@/utils/api";
import { normalizePublicContact } from "@/lib/publicContact";
import { canonicalUrl, DEFAULT_OG_IMAGE } from "@/app/seoConfig.js";

export const revalidate = 3600;

async function getPost(slug) {
  try {
    const response = await fetch(`${API_URL}/post/${slug}`, {
      next: { revalidate: 3600, tags: ["posts", `post-${slug}`] },
      headers: { Accept: "application/json" },
    });

    if (response.status === 404) return null;
    if (!response.ok) return null;

    const data = await response.json();
    return normalizePublicContact(data.data);
  } catch (error) {
    console.error("[LEGACY_BLOG_SLUG_FETCH_ERROR]", error?.message);
    return null;
  }
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const post = await getPost(slug);

  if (!post) {
    const fallbackImage = canonicalUrl(DEFAULT_OG_IMAGE);
    return {
      title: "Article Not Found | Kraviona",
      robots: { index: false, follow: false },
      openGraph: {
        images: [fallbackImage],
      },
      twitter: {
        images: [fallbackImage],
      },
    };
  }

  const cat = post.category?.slug || (post.contentType === "news" ? "news" : "blog");
  const targetSlug = post.slug || slug;
  const canonical = canonicalUrl(`/${cat}/${targetSlug}`);

  return {
    title: post.title,
    alternates: {
      canonical,
    },
  };
}

export default async function LegacyBlogSlugPage({ params }) {
  const { slug } = await params;
  const post = await getPost(slug);

  if (!post) notFound();

  const cat = post.category?.slug || (post.contentType === "news" ? "news" : "blog");
  const targetSlug = post.slug || slug;

  // HTTP 301 Permanent Redirect to new /{category}/{slug} structure
  permanentRedirect(`/${cat}/${targetSlug}`);
}
