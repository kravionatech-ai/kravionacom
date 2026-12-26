import { reviewArticlePreview } from "@/lib/articlePreviews.mjs";
import { getExcerpt } from "@/utils/dataHelpers";
import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { API_URL } from "@/utils/api";
import { canonicalUrl, defaultRobots } from "@/app/seoConfig.js";

export const revalidate = 3600;

const authorSchema = {
  "@context": "https://schema.org",
  "@type": "Person",
  "@id": "https://www.kraviona.com/authors/amar-kumar#person",
  name: "Amar Kumar",

  worksFor: {
    "@type": "Organization",
    "@id": "https://www.kraviona.com/#org",
    name: "Kraviona Tech Solutions",
    url: "https://www.kraviona.com",
  },
  url: "https://www.kraviona.com/authors/amar-kumar",
  image: "https://www.kraviona.com/amar.jpeg",

};

const authorBreadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: "https://www.kraviona.com" },

    { "@type": "ListItem", position: 2, name: "Amar Kumar", item: "https://www.kraviona.com/authors/amar-kumar" },
  ],
};

export const metadata = {
  title: {
    absolute: "Amar Kumar — Founder & Technical Architect | Kraviona",
  },
  description:
    "Read guides by Amar Kumar, Founder and Technical Architect at Kraviona, covering Next.js, MERN stack engineering, AI automation, and technical SEO.",
  alternates: {
    canonical: canonicalUrl("/authors/amar-kumar"),
  },
  openGraph: {
    title: "Amar Kumar — Founder & Technical Architect | Kraviona",
    description:
      "Read guides by Amar Kumar, Founder and Technical Architect at Kraviona, covering Next.js, MERN stack engineering, AI automation, and technical SEO.",
    url: canonicalUrl("/authors/amar-kumar"),
    type: "profile",
    images: [
      {
        url: "https://www.kraviona.com/amar.jpeg",
        width: 800,
        height: 800,
        alt: "Amar Kumar",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "Amar Kumar — Founder & Technical Architect | Kraviona",
    description:
      "Read guides by Amar Kumar, Founder and Technical Architect at Kraviona, covering Next.js, MERN stack engineering, AI automation, and technical SEO.",
    images: ["https://www.kraviona.com/amar.jpeg"],
  },
  robots: defaultRobots,
};

async function getAuthorPosts() {
  try {
    const res = await fetch(`${API_URL}/public/posts?limit=100&page=1`, {
      next: { revalidate: 3600, tags: ["posts", "team"] },
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return [];
    const data = await res.json();
    const list = Array.isArray(data?.posts)
      ? data.posts
      : Array.isArray(data?.data)
        ? data.data
        : [];
    return list.map(reviewArticlePreview);
  } catch (err) {
    console.error("[AUTHOR_POSTS_FETCH_ERROR]", err?.message);
    return [];
  }
}

export default async function AmarKumarAuthorPage() {
  const posts = await getAuthorPosts();
  const featuredPosts = posts.slice(0, 12);
  const archivePosts = posts.slice(12);

  return (
    <>
      <JsonLd data={[authorSchema, authorBreadcrumbSchema]} />

      <div className="min-h-screen bg-[#FEFCF9] text-[#1A3840] pt-28 pb-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <h1 className="text-4xl font-bold mb-4">Amar Kumar</h1>
          <div className="mb-10 rounded-2xl border border-[#E8E4DE] bg-white p-6 shadow-2xs">
            <p className="text-xs font-bold uppercase tracking-widest text-[#C85A3C]">
              Founder &amp; Lead Engineer · East Delhi, India
            </p>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#496970]">
              Amar Kumar is the Founder of Kraviona Tech Solutions and a Full-Stack &amp; Technical SEO Architect working across Next.js, React, Node.js, MongoDB, cloud infrastructure, and practical AI workflow integrations. All engineering tutorials and search diagnostics authored here reflect verified code implementations and live technical audits.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-[#2D6E7A]">
              <Link href="/team" className="rounded-lg bg-[#EAF3F5] px-3 py-1.5 hover:underline">Team Directory</Link>
              <Link href="/services/technical-seo" className="rounded-lg bg-[#EAF3F5] px-3 py-1.5 hover:underline">Technical SEO</Link>
              <Link href="/services/mern-stack-development" className="rounded-lg bg-[#EAF3F5] px-3 py-1.5 hover:underline">MERN Development</Link>
              <Link href="/contact" className="rounded-lg bg-[#EAF3F5] px-3 py-1.5 hover:underline">Contact</Link>
            </div>
          </div>
          {/* Recent Articles Authored */}
          <div>
            <div className="flex items-center justify-between mb-8 border-b border-[#E8E4DE] pb-4">
              <div>
                <h2 className="font-heading text-2xl font-extrabold text-[#1A3840]">
                  Recent Kraviona articles
                </h2>
                <p className="text-xs text-[#5A7A82] mt-1">
                  Architectural guides, technical analyses, and search engineering insights.
                </p>
              </div>
              <Link
                href="/blog"
                className="text-xs font-bold text-[#2D6E7A] hover:text-[#C85A3C] transition-colors"
              >
                View all articles &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {featuredPosts.map((post) => {
                const cat = post.category?.slug || (post.contentType === "news" ? "news" : "blog");
                const href = `/${cat}/${post.slug}`;
                return (
                  <Link
                    key={post.slug}
                    href={href}
                    className="group rounded-2xl border border-[#E8E4DE] bg-white p-6 shadow-2xs hover:border-[#2D6E7A]/50 hover:shadow-md transition-all"
                  >
                    <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#C85A3C] mb-2">
                      <span>{post.category?.name || "Engineering"}</span>
                      <span>•</span>
                      <span className="text-[#5A7A82]">Technical Guide</span>
                    </div>
                    <h3 className="font-bold text-base text-[#1A3840] group-hover:text-[#2D6E7A] transition-colors mb-2 line-clamp-2">
                      {post.title}
                    </h3>
                    <p className="text-xs text-[#5A7A82] leading-relaxed mb-4">
                      {getExcerpt(post)}
                    </p>
                    <div className="flex items-center justify-between text-[11px] font-medium text-[#5A7A82]">
                      <span className="text-[#2D6E7A] font-semibold group-hover:underline">Read article &rarr;</span>
                    </div>
                  </Link>
                );
              })}
            </div>

            {archivePosts.length > 0 && (
              <div className="mt-12 rounded-2xl border border-[#E8E4DE] bg-white p-6 shadow-2xs">
                <h2 className="text-lg font-extrabold text-[#1A3840] mb-4">
                  Complete Published Technical Archive ({posts.length} articles)
                </h2>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-sm">
                  {archivePosts.map((post) => {
                    const cat = post.category?.slug || (post.contentType === "news" ? "news" : "blog");
                    return (
                      <li key={post.slug} className="truncate">
                        <Link
                          href={`/${cat}/${post.slug}`}
                          className="text-[#2D6E7A] hover:text-[#C85A3C] font-medium hover:underline"
                        >
                          {post.title}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

        </div>
      </div>
    </>
  );
}
