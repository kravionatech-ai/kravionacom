"use client";

import { reviewArticlePreview } from "@/lib/articlePreviews.mjs";
import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { getId } from "@/utils/dataHelpers";
import { API_URL } from "@/utils/api";
import PostCard from "@/components/Card/PostCard";

const CATEGORY_CONFIG = {
  "ai-news": {
    heading: "AI news",
    highlight: "Announcements and availability",
    subtitle: "When a model launches, check who can actually use it. Look for the release date, eligible plans, regional restrictions and a link to the provider’s announcement. A demonstration can show a feature before customers have access.",
    serviceName: "AI automation",
    serviceHref: "/services/ai-automation",
    serviceDesc: "Evaluate a model against a workflow.",
  },
  "web-3-development": {
    heading: "Web3 development",
    highlight: "Ownership and access",
    subtitle: "Follow an asset from creation to transfer. Check where its details live, who controls the account and what happens if a user loses access. Separate the actions the ledger records from the permissions managed by the application.",
    serviceName: "API development",
    serviceHref: "/services/api-development",
    serviceDesc: "Plan how applications exchange records.",
  },
  "next-gen-web-development": {
    heading: "Web development",
    highlight: "Rendering and delivery",
    subtitle: "Choose a page that changes frequently. Compare what a visitor receives in the initial HTML with what appears after scripts run. Then publish an edit and check when it reaches the browser. These observations help narrow down rendering and caching issues.",
    serviceName: "Next.js development",
    serviceHref: "/services/nextjs-development",
    serviceDesc: "Discuss rendering and caching decisions.",
  },
  "devops-and-cloud": {
    heading: "DevOps and cloud",
    highlight: "Release planning",
    subtitle: "Start with a release you can reverse. Record which version is running, which environment variables it needs and how to restore the previous build. Test a failed health check before sending traffic to the new version. Separate database changes that cannot be undone by rolling back application code.",
    serviceName: "Backend development",
    serviceHref: "/services/backend-development",
    serviceDesc: "Discuss deployment checks and API dependencies.",
  },
  "technology-and-programming": {
    heading: "Technology and programming",
    highlight: "Implementation choices",
    subtitle: "Compare tools against the same small feature. For a contact form, test an invalid email, a repeated submission and a slow response. Note which checks run in the browser and which must be repeated on the server. Use the results to identify missing tests before choosing a library.",
    serviceName: "Full-stack development",
    serviceHref: "/services/full-stack-development",
    serviceDesc: "Review how frontend and backend decisions fit together.",
  },
  blockchain: {
    heading: "Blockchain",
    highlight: "Architecture decisions",
    subtitle: "Before choosing a ledger, list the organisations that need to write records and who can resolve a dispute. Compare that arrangement with an ordinary database and an audit log. Try correcting a mistaken entry on paper first. The correction process often reveals who actually controls the record.",
    serviceName: "Database architecture",
    serviceHref: "/services/database-architecture",
    serviceDesc: "Compare storage and audit requirements.",
  },
  "mern-stack": {
    heading: "MERN Stack",
    highlight: "Tutorials & Guides",
    subtitle: "Trace one form submission from React to an Express route and then to MongoDB. Look for where the request is validated, what happens on a duplicate submission and how the interface handles an unsuccessful save.",
    serviceName: "MERN Stack Development Services",
    serviceHref: "/services/mern-stack-development",
    serviceDesc: "Looking to build a production MERN application? Explore our Delhi NCR engineering services.",
  },
  "technical-seo": {
    heading: "Technical SEO",
    highlight: "Guide & Best Practices",
    subtitle: "If a page disappears from search, start with its HTTP response and canonical link. Compare internal links with the sitemap, then inspect the rendered content. Separate discovery problems from changes in ranking for a particular query.",
    serviceName: "Technical SEO Services",
    serviceHref: "/services/technical-seo",
    serviceDesc: "Investigate crawling, indexing and structured data.",
  },
  "web-performance": {
    heading: "Web Performance",
    highlight: "Optimization Guide",
    subtitle: "Start with what the visitor noticed. Did the main image arrive late, did a tap appear to do nothing, or did the layout move? Each symptom points to a different measurement. Reproduce the problem before comparing fixes.",
    serviceName: "Web Performance Optimization Services",
    serviceHref: "/services/web-performance-optimization",
    serviceDesc: "Need help diagnosing slow pages or delayed interactions?",
  },
  "ai-and-automation": {
    heading: "AI & Automation",
    highlight: "Articles & Guides",
    subtitle: "Pick a repeated task and write down the exceptions. A system that drafts a reply needs different controls from one that can issue a refund. Compare these workflows by checking what the software can read, change and send.",
    serviceName: "AI Workflow Automation Services",
    serviceHref: "/services/ai-automation",
    serviceDesc: "Ready to automate workflows or deploy custom AI chatbots in production?",
  },
};

// --- Animations ---
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, scale: 0.98, y: 30 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: "spring", stiffness: 70, damping: 20 },
  },
};

const CategoryWiseBlog = ({
  category,
  initialPosts = [],
  initialPagination = null,
}) => {
  const [posts, setPosts] = useState(initialPosts);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(initialPagination);
  const hasGuide = category === "web-performance";
  const [isLoading, setIsLoading] = useState(!hasGuide && initialPosts.length === 0);
  const skipInitialFetchRef = useRef(hasGuide || initialPosts.length > 0);

  // 1. Fetch Posts based on the category slug
  useEffect(() => {
    if (skipInitialFetchRef.current && page === 1) {
      skipInitialFetchRef.current = false;
      return;
    }
    const controller = new AbortController();

    const fetchCategoryPosts = async () => {
      setIsLoading(true);
      try {
        const url = `${API_URL}/public/posts?category=${encodeURIComponent(category)}&page=${page}&limit=12`;
        const response = await fetch(url, {
          cache: "no-store",
          headers: { Accept: "application/json" },
          signal: controller.signal,
        });

        if (!response.ok) {
          setPosts([]);
          return;
        }

        const result = await response.json();
        const allPosts = Array.isArray(result.posts)
          ? result.posts
          : Array.isArray(result.data)
            ? result.data
            : Array.isArray(result)
              ? result
              : [];
        setPosts(
          allPosts.map(reviewArticlePreview).filter((post) => {
            const slug = post?.category?.slug;
            const nameSlug = post?.category?.name
              ?.toLowerCase()
              .trim()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-|-$/g, "");
            return post?.slug && (slug === category || nameSlug === category);
          }),
        );
        setPagination(result.pagination || null);
      } catch (error) {
        if (error?.name === "AbortError") return;
        console.warn("[CategoryWiseBlog] Fetch error:", error?.message || error);
        setPosts([]);
      } finally {
        setIsLoading(false);
      }
    };
    if (category) {
      fetchCategoryPosts();
    }

    return () => controller.abort();
  }, [category, page]);

  // 2. Format the Category Name for the Header
  const formattedCategoryName =
    posts.length > 0 && posts[0].category?.name
      ? posts[0].category.name
      : category.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
  const catMeta = CATEGORY_CONFIG[category] || null;

  return (
    <section className="py-24 md:py-32 bg-[#F5F7F8] font-sans min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb & Header */}
        <div className="mb-16 md:mb-24 text-center max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex items-center justify-center gap-2 mb-6 text-xs font-semibold text-gray-500">
              <Link href="/" className="hover:text-[#1A2E33]">Home</Link>
              <span>/</span>
              <Link href="/category" className="hover:text-[#1A2E33]">Categories</Link>
              <span>/</span>
              <span className="text-[#E8622A] text-[10px] font-black uppercase tracking-widest px-3 py-1 bg-[#E8622A]/10 rounded-md capitalize">
                {formattedCategoryName}
              </span>
            </div>

            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-[#1A2E33] tracking-tight leading-[1.1] capitalize">
              {catMeta ? catMeta.heading : formattedCategoryName}{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#2A4A52] to-[#E8622A]">
                {catMeta ? catMeta.highlight : "Articles & Guides"}
              </span>
            </h1>

            <p className="mt-6 text-gray-500 text-lg">
              {catMeta
                ? catMeta.subtitle
                : `Explore our latest tutorials, technical guides, and insights focused on ${formattedCategoryName}.`}
            </p>

            {catMeta && (
              <div className="mt-8 inline-flex flex-col sm:flex-row items-center gap-3 rounded-2xl border border-[#2A4A52]/20 bg-white px-5 py-3.5 shadow-xs text-left">
                <span className="text-xs text-gray-600">{catMeta.serviceDesc}</span>
                <Link
                  href={catMeta.serviceHref}
                  className="shrink-0 rounded-xl bg-[#2A4A52] px-4 py-2 text-xs font-bold text-white hover:bg-[#E8622A] transition-colors"
                >
                  {catMeta.serviceName} →
                </Link>
              </div>
            )}
          </motion.div>
        </div>

        {hasGuide && (
          <article className="mx-auto mb-14 max-w-3xl space-y-6 rounded-2xl border border-gray-200 bg-white p-6 leading-7 text-[#23474D] sm:p-10">
            <h2 className="text-2xl font-bold">Which speed problem should you fix first?</h2>
            <p>
              Pick a page that matters to visitors, such as a product page or booking form.
              Check it in <a className="underline" href="https://pagespeed.web.dev/">PageSpeed Insights</a>.
              Compare mobile and desktop separately. When field data is available, check whether
              it describes this URL or the whole site. Use a lab trace to investigate the problem.
            </p>
            <h3 className="text-lg font-bold">The main image appears late</h3>
            <p>
              Check Largest Contentful Paint (LCP). If the hero image is the largest element,
              inspect when its request starts. A late start can mean it is hidden behind a script
              or lazy loading. If the download itself is slow, compare the file size with the
              dimensions needed on a phone.
            </p>
            <h3 className="text-lg font-bold">A tap feels unresponsive</h3>
            <p>
              Check Interaction to Next Paint (INP). Record the slow action, for example opening
              a filter on a long catalogue. If the browser rebuilds every product card before
              it shows the selected filter, update the control first and split the rendering work.
            </p>
            <h3 className="text-lg font-bold">The page jumps while loading</h3>
            <p>
              Check Cumulative Layout Shift (CLS). Reload with a slow connection and watch the
              area above the moving text. Reserve space for images, embeds and ad slots before
              they load. Repeat the same test with empty and filled slots.
            </p>
            <p>
              Keep a record of the URL, device, release date and metric you changed. Retest
              under the same conditions, then check the next field data window. See
              {" "}<a className="underline" href="https://web.dev/articles/vitals">Google’s Web Vitals guidance</a>
              {" "}and our <Link className="underline" href="/next-gen-web-development/core-web-vitals-2026-guide">Core Web Vitals guide</Link>.
            </p>
          </article>
        )}
        {/* Loading State */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-[#2A4A52]">
            <Loader2 size={40} className="animate-spin mb-4" />
            <p className="font-medium animate-pulse tracking-widest uppercase text-xs">
              Loading Articles...
            </p>
          </div>
        ) : posts.length > 0 ? (
          /* Blog Grid */
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-y-16 gap-x-12"
          >
            {posts
              .filter((post) => post?.slug)
              .map((post, idx) => {
                const postId = getId(post._id);
                return (
                  <motion.div
                    key={`${post.title || postId || post.slug}-${idx}`}
                    variants={cardVariants}
                  >
                    <PostCard post={post} />
                  </motion.div>
                );
              })}
          </motion.div>
        ) : hasGuide ? null : (
          /* Empty State */
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-20 max-w-xl mx-auto bg-white rounded-3xl border border-gray-100 shadow-sm p-12"
          >
            <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center mx-auto mb-6 text-gray-300">
              <svg
                className="w-8 h-8"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"
                />
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-[#1A2E33] mb-3">
              No articles found
            </h3>
            <p className="text-gray-500 mb-8">
              We are currently working on fresh content for the{" "}
              <span className="font-bold text-[#E8622A] capitalize">
                {formattedCategoryName}
              </span>{" "}
              category. Check back soon!
            </p>
            <Link
              href="/blog"
              className="inline-block px-8 py-4 bg-[#E8622A] text-white rounded-xl font-bold text-xs uppercase tracking-[0.2em] hover:bg-[#B84A1A] transition-all shadow-brand-sm"
            >
              Back to All Articles
            </Link>
          </motion.div>
        )}
        {(pagination?.totalPages || 0) > 1 && (
          <nav
            className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-gray-200 pt-6"
            aria-label={`${formattedCategoryName} article pagination`}
          >
            <p className="text-sm font-semibold text-gray-500">
              Page {pagination.currentPage} of {pagination.totalPages}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!pagination.hasPreviousPage || isLoading}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-bold text-dark transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={!pagination.hasNextPage || isLoading}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg bg-[#E8622A] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#B84A1A] shadow-brand-sm disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </nav>
        )}
      </div>
    </section>
  );
};

export default CategoryWiseBlog;
