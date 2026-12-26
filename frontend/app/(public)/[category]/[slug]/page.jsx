import { articleExcerpt } from "@/lib/articleExcerpt.mjs";
import { reviewArticlePreview } from "@/lib/articlePreviews.mjs";
import { repairArticleLinks } from "@/lib/articleLinks.mjs";
import { notFound, permanentRedirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { CalendarDays, Clock, Linkedin, Mail, ArrowLeft, Tag, Compass, ArrowRight, ShieldCheck, CheckCircle2, Zap, PhoneCall } from "lucide-react";
import BlogEngagement from "@/components/Blog/BlogEngagement";
import BlogDetailPage from "@/components/Blog/BlogDetails/BlogDetailPage";
import BlogPushSubscribe from "@/components/Blog/BlogPushSubscribe";
import BlogSidebar from "@/components/Blog/BlogSidebar";
import ServicesShowcaseSection from "@/components/Blog/ServicesShowcaseSection";
import SocialShareButtons from "@/components/Blog/SocialShareButtons";
import PostCard from "@/components/Card/PostCard";
import NewsCard from "@/components/News/NewsCard";
import ReadingProgress from "@/components/Blog/ReadingProgress";
import { JsonLd } from "@/components/JsonLd";
import { getPublicSiteSeoSettings, resolveSiteRobots } from "@/lib/siteSettings";
import { canonicalUrl, absoluteImageUrl, defaultRobots, DEFAULT_OG_IMAGE, SITE_TWITTER, normalizeStructuredData } from "@/app/seoConfig.js";
import { API_URL } from "@/utils/api";
import { PUBLIC_CONTACT_EMAIL, normalizePublicContact } from "@/lib/publicContact";
import {
  formatDate,
  getDate,
  getImageAlt,
  getImageUrl,
} from "@/utils/dataHelpers";
import { getAuthorAvatar } from "@/lib/utils/imageUrl";
import { prepareArticle } from "@/lib/articlePresentation.mjs";

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    const response = await fetch(`${API_URL}/public/posts?page=1&limit=250`, {
      next: { revalidate: 3600, tags: ["posts"] },
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return [];
    const data = await response.json();
    const posts = Array.isArray(data?.posts)
      ? data.posts
      : Array.isArray(data?.data)
        ? data.data
        : [];
    return posts
      .filter((p) => p?.slug)
      .map((p) => ({
        category: p.category?.slug || (p.contentType === "news" ? "news" : "blog"),
        slug: p.slug,
      }));
  } catch {
    return [];
  }
}

const plainText = (value = "") =>
  String(value)
    .replace(/<[^>]*>?/gm, "")
    .replace(/\s+/g, " ")
    .trim();

function getArticleSchemaType(blog) {
  const explicitType = String(blog?.schemaType || "").trim();
  const allowedTypes = new Set([
    "Article",
    "BlogPosting",
    "TechArticle",
    "NewsArticle",
  ]);

  if (allowedTypes.has(explicitType)) return explicitType;
  if (blog?.contentType === "news") return "NewsArticle";

  const searchable = `${blog?.title || ""} ${blog?.category?.name || ""} ${blog?.category?.slug || ""}`.toLowerCase();
  if (
    searchable.includes("how to") ||
    searchable.includes("guide") ||
    searchable.includes("setup") ||
    searchable.includes("architecture") ||
    searchable.includes("tutorial") ||
    searchable.includes("benchmark")
  ) {
    return "TechArticle";
  }

  return "Article";
}

function getAuthorProfile(blog) {
  const author = blog?.author || {};
  const account = blog?.userID && typeof blog.userID === "object" ? blog.userID : {};
  const profile = account.profile || {};
  const name = account.name || author.name;
  const isFounder = name === "Amar Kumar";
  const avatar = account.avatar || profile.avatar || author.avatar || author.image || author.profileImage;
  return {
    name: name || "Kraviona Tech Solutions",
    hasByline: Boolean(name),
    username: account.username || author.username || "",
    role: name ? "Author" : "Publisher",
    bio: "",
    avatar: typeof avatar === "string" && avatar && !avatar.includes("api.kraviona.com/avatar") ? getAuthorAvatar(avatar) : (isFounder ? "/amar.jpeg" : null),
    linkedin: "",
    email: PUBLIC_CONTACT_EMAIL,
  };
}

// ─── Data Fetchers ────────────────────────────────────────────────────────────

async function getPost(slug) {
  try {
    const response = await fetch(`${API_URL}/post/${slug}`, {
      next: { revalidate: 3600, tags: ["posts", `post-${slug}`] },
      headers: { Accept: "application/json" },
    });

    if (response.status === 404) return null;
    if (!response.ok) return null;

    const data = await response.json();
    return prepareArticle(normalizePublicContact(data.data));
  } catch (error) {
    console.error("[POST_FETCH_ERROR]", error?.message);
    return null;
  }
}

async function getRecommendedPosts(contentType = "blog") {
  try {
    const url = `${API_URL}/public/posts?contentType=${contentType}&page=1&limit=20`;
    const response = await fetch(url, {
      next: { revalidate: 3600, tags: ["posts"] },
      headers: { Accept: "application/json" },
    });

    if (!response.ok) return [];

    const data = await response.json();
    const posts = Array.isArray(data.posts)
      ? data.posts
      : Array.isArray(data.data)
        ? data.data
        : [];
    return normalizePublicContact(posts.map(reviewArticlePreview));
  } catch {
    return [];
  }
}

// ─── Metadata ─────────────────────────────────────────────────────────────────

export async function generateMetadata({ params }) {
  const siteSettings = await getPublicSiteSeoSettings();
  const globalSeo = siteSettings?.seoSettings || {};
  const twitterHandle = globalSeo.twitterHandle || SITE_TWITTER;
  const { slug } = await params;
  const post = await getPost(slug);

  if (!post) {
    return {
      title: "Article Not Found | Kraviona",
      description: "The requested article could not be found.",
      robots: { index: false, follow: false },
    };
  }

  const canonicalCategory =
    post.category?.slug || (post.contentType === "news" ? "news" : "blog");
  const postCanonical = canonicalUrl(`/${canonicalCategory}/${post.slug || slug}`);

  let seoTitle = post.metaTitle ? String(post.metaTitle).trim() : "";
  if (seoTitle.length > 65) {
    seoTitle = seoTitle.replace(/\s*\|\s*Kraviona Tech Solutions$/i, "").replace(/\s*\|\s*Kraviona(?:\s+News)?$/i, "").trim();
  }
  if (!seoTitle) {
    if (slug === "mern-stack-development-company-delhi") {
      seoTitle = "MERN Stack Development Company in Delhi | Kraviona";
    } else {
      const brand = post.contentType === "news" ? "Kraviona News" : "Kraviona";
      const full = `${post.title} | ${brand}`;
      seoTitle = full.length <= 60 ? full : (post.title.length <= 58 ? post.title : `${post.title.substring(0, 57).trim()}…`);
    }
  }

  const description =
    post.metaDescription ||
    post.excerpt ||
    post.content?.replace(/<[^>]*>?/gm, "").substring(0, 160) ||
    "Insights and engineering solutions from Kraviona Tech Solutions.";

  const featuredImageUrl = getImageUrl(post);

  return {
    title: { absolute: seoTitle },
    description,
    alternates: {
      canonical: postCanonical,
    },
    openGraph: {
      title: post.ogTitle || seoTitle,
      description: post.ogDescription || description,
      url: postCanonical,
      type: "article",
      publishedTime: post.publishedAt || post.createdAt,
      modifiedTime: post.updatedAt || post.publishedAt || post.createdAt,
      authors: getAuthorProfile(post).name === "Amar Kumar" ? ["https://www.kraviona.com/authors/amar-kumar"] : undefined,
      section: post.category?.name || (post.contentType === "news" ? "News" : "Tech"),
      tags: post.focusKeywords?.length ? post.focusKeywords : post.tags || [],
      images: [
        {
          url: featuredImageUrl || canonicalUrl(DEFAULT_OG_IMAGE),
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: post.twitterTitle || post.ogTitle || seoTitle,
      description: post.twitterDescription || post.ogDescription || description,
      images: [featuredImageUrl || canonicalUrl(DEFAULT_OG_IMAGE)],
      creator: twitterHandle,
      site: twitterHandle,
    },
    robots:
      post.isNoIndex || post.isNoFollow
        ? { index: !post.isNoIndex, follow: !post.isNoFollow }
        : resolveSiteRobots(globalSeo, defaultRobots, false),
  };
}

// ─── Main Page Component ──────────────────────────────────────────────────────


function getServiceBridgeData(post) {
  const text = `${post?.category?.slug || ""} ${post?.category?.name || ""} ${post?.title || ""} ${post?.slug || ""}`.toLowerCase();

  if (text.includes("chatbot") || text.includes("whatsapp")) {
    return {
      badge: "Conversational AI & Support",
      title: "Want a custom AI chatbot trained on your business data?",
      description: "Kraviona builds custom AI chatbots and WhatsApp automation assistants grounded in your private docs, CRM, and catalogs—built for 24/7 lead capture and support.",
      primaryService: {
        name: "Custom AI Chatbot Development Services",
        href: "/services/ai-chatbot-development",
        tagline: "RAG knowledge chatbots for Web & WhatsApp",
      },
      secondaryService: {
        name: "AI Workflow Automation Services",
        href: "/services/ai-automation",
        tagline: "Connect chatbots to CRM & n8n workflows",
      },
      ctaText: "Explore Chatbot Development",
      ctaHref: "/contact",
    };
  }

  if (text.includes("core web vitals") || text.includes("web-performance") || text.includes("page speed") || text.includes("speed")) {
    return {
      badge: "Web Performance & Core Web Vitals",
      title: "Slow pages costing you rankings and conversions?",
      description: "Our engineers diagnose JS bundle bloat, server latency, LCP, INP, and CLS bottlenecks to identify performance improvements.",
      primaryService: {
        name: "Web Performance Optimization Services",
        href: "/services/web-performance-optimization",
        tagline: "Sub-1.8s LCP & Core Web Vitals remediation",
      },
      secondaryService: {
        name: "Technical SEO Services",
        href: "/services/technical-seo",
        tagline: "Crawlability, schema & search architecture",
      },
      ctaText: "Book a Speed & SEO Audit",
      ctaHref: "/contact",
    };
  }

  if (text.includes("seo") || text.includes("crawl") || text.includes("traffic") || text.includes("keyword") || text.includes("core update") || text.includes("answer engine")) {
    return {
      badge: "Technical SEO, AEO & GEO",
      title: "Need to fix crawl errors, optimize speed, or scale organic rankings?",
      description: "Kraviona's Technical SEO team conducts deep crawl audits, fixes canonical and indexation issues, passes Core Web Vitals, and optimizes for Google and AI answer engines.",
      primaryService: {
        name: "Technical SEO Services",
        href: "/services/technical-seo",
        tagline: "Technical SEO audits, schema, AEO & GEO",
      },
      secondaryService: {
        name: "Web Performance Optimization Services",
        href: "/services/web-performance-optimization",
        tagline: "Website speed & Core Web Vitals fixes",
      },
      ctaText: "Book a Technical SEO Discovery Call",
      ctaHref: "/contact",
    };
  }

  if (text.includes("mern") || text.includes("hire-mern")) {
    return {
      badge: "MERN Stack Engineering",
      title: "Looking to build or scale a production MERN stack application?",
      description: "Partner with Kraviona's Delhi NCR MERN stack engineers for clean MongoDB, Express.js, React, and Node.js architectures—from MVPs to enterprise web apps.",
      primaryService: {
        name: "MERN Stack Development Services",
        href: "/services/mern-stack-development",
        tagline: "Production MongoDB, Express, React & Node.js",
      },
      secondaryService: {
        name: "Full Stack Development Services",
        href: "/services/full-stack-development",
        tagline: "Multi-stack cloud web engineering",
      },
      ctaText: "Discuss Your MERN Project",
      ctaHref: "/contact",
    };
  }

  if (text.includes("next") || text.includes("react")) {
    return {
      badge: "Modern Frontend & SSR Engineering",
      title: "Building a fast, search-ready Next.js or React web application?",
      description: "We engineer Next.js App Router and React frontends with Core Web Vitals in mind, clean component systems, and strong SEO performance.",
      primaryService: {
        name: "Next.js Development Company India",
        href: "/services/nextjs-development",
        tagline: "App Router, Server Components & SSR",
      },
      secondaryService: {
        name: "React.js Development Services",
        href: "/services/react-development",
        tagline: "Interactive React dashboards & web apps",
      },
      ctaText: "Discuss Your Web Project",
      ctaHref: "/contact",
    };
  }

  if (text.includes("node") || text.includes("aws") || text.includes("deploy") || text.includes("cloud") || text.includes("docker") || text.includes("zero trust")) {
    return {
      badge: "Node.js, Cloud & Backend Systems",
      title: "Need scalable Node.js APIs, cloud deployment, or backend security?",
      description: "We architect low-latency Node.js microservices, AWS/Docker deployments, and secure RESTful/GraphQL APIs built for high concurrency.",
      primaryService: {
        name: "Node.js Development Services",
        href: "/services/nodejs-development",
        tagline: "Scalable Node.js APIs & AWS deployment",
      },
      secondaryService: {
        name: "Backend Development Services",
        href: "/services/backend-development",
        tagline: "Secure server logic & cloud infrastructure",
      },
      ctaText: "Consult with Backend Engineers",
      ctaHref: "/contact",
    };
  }

  if (text.includes("ai") || text.includes("agent") || text.includes("automation") || text.includes("n8n") || text.includes("chatgpt") || text.includes("claude") || text.includes("mcp")) {
    return {
      badge: "AI Workflow Automation & Agents",
      title: "Want to automate repetitive workflows or deploy business AI agents?",
      description: "Kraviona builds custom n8n pipelines, autonomous AI workflows, and enterprise RAG integrations connected directly to your CRM and operations.",
      primaryService: {
        name: "AI Workflow Automation Services",
        href: "/services/ai-automation",
        tagline: "Custom n8n workflows & autonomous AI pipelines",
      },
      secondaryService: {
        name: "Custom AI Chatbot Development",
        href: "/services/ai-chatbot-development",
        tagline: "24/7 lead qualification & knowledge bots",
      },
      ctaText: "Schedule an AI Discovery Call",
      ctaHref: "/contact",
    };
  }

  if (text.includes("javascript") || text.includes("typescript") || text.includes("tech stack") || text.includes("full-stack") || text.includes("full stack") || text.includes("vibe coding")) {
    return {
      badge: "Full-Stack & Custom Software",
      title: "Choosing the right architecture for your web application?",
      description: "Kraviona engineers custom web applications and full-stack software products with TypeScript, Next.js, Node.js, and Python tailored to your business goals.",
      primaryService: {
        name: "Full Stack Development Services",
        href: "/services/full-stack-development",
        tagline: "End-to-end TypeScript, React, Node & Python",
      },
      secondaryService: {
        name: "Web Application Development Services",
        href: "/services/web-app-development",
        tagline: "Custom portals, SaaS & business web apps",
      },
      ctaText: "Book a Free Tech Consultation",
      ctaHref: "/contact",
    };
  }

  return {
    badge: "Custom Software & Technical SEO",
    title: "Partner with an engineering team to build your next product",
    description: "Kraviona combines custom software engineering with data-driven technical SEO to help businesses in Delhi NCR and globally launch faster and rank higher.",
    primaryService: {
      name: "Custom Software Development Services",
      href: "/services/web-development",
      tagline: "Custom software, web platforms & IT systems",
    },
    secondaryService: {
      name: "Technical SEO Services",
      href: "/services/technical-seo",
      tagline: "Turn technical quality into organic rankings",
    },
    ctaText: "Book a Free Technical Discovery Call",
    ctaHref: "/contact",
  };
}

const ArticleServiceBridge = ({ post }) => {
  const data = getServiceBridgeData(post);
  return (
    <div className="my-12 rounded-3xl border border-[#2A4A52]/20 bg-gradient-to-br from-[#1A2E33] via-[#243F45] to-[#0A2024] p-8 text-white shadow-xl relative overflow-hidden">
      <div className="absolute top-0 right-0 w-80 h-80 bg-[#E8622A]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="relative z-10">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#E8622A]/20 border border-[#E8622A]/40 px-3.5 py-1 text-xs font-black uppercase tracking-wider text-[#FF8E5C] mb-4">
          <Compass className="h-3.5 w-3.5" />
          <span>{data.badge}</span>
        </div>
        <h3 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight mb-3">
          {data.title}
        </h3>
        <p className="text-white/80 text-sm sm:text-base leading-relaxed mb-8 max-w-3xl">
          {data.description}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
          <Link
            href={data.primaryService.href}
            className="group rounded-2xl border border-white/15 bg-white/5 p-5 backdrop-blur-sm hover:border-[#E8622A]/60 hover:bg-white/10 transition-all"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-extrabold text-white group-hover:text-[#FF8E5C] transition-colors text-base">
                {data.primaryService.name}
              </span>
              <ArrowRight className="h-4 w-4 text-[#FF8E5C] transform group-hover:translate-x-1 transition-transform" />
            </div>
            <p className="text-xs text-white/70 leading-relaxed">
              {data.primaryService.tagline}
            </p>
          </Link>

          <Link
            href={data.secondaryService.href}
            className="group rounded-2xl border border-white/15 bg-white/5 p-5 backdrop-blur-sm hover:border-[#E8622A]/60 hover:bg-white/10 transition-all"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-extrabold text-white group-hover:text-[#FF8E5C] transition-colors text-base">
                {data.secondaryService.name}
              </span>
              <ArrowRight className="h-4 w-4 text-[#FF8E5C] transform group-hover:translate-x-1 transition-transform" />
            </div>
            <p className="text-xs text-white/70 leading-relaxed">
              {data.secondaryService.tagline}
            </p>
          </Link>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-white/15">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-emerald-400 flex-shrink-0" />
            <span className="text-xs font-semibold text-white/90">
              Discuss a specific technical problem
            </span>
          </div>
          <Link
            href={data.ctaHref}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#E8622A] px-6 py-3 text-xs font-bold text-white shadow-brand-md hover:bg-[#B84A1A] transition-all flex-shrink-0 w-full sm:w-auto"
          >
            {data.ctaText} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default async function PostDetailPage({ params }) {
  const { category, slug } = await params;
  const record = await getPost(slug);
  if (!record) notFound();
  const post = { ...record, content: repairArticleLinks(record.content) };

  // Canonical Category & Slug Guard (301 Permanent Redirect)
  const canonicalCategory =
    post.category?.slug || (post.contentType === "news" ? "news" : "blog");
  const canonicalSlug = post.slug || slug;

  if (category !== canonicalCategory || slug !== canonicalSlug) {
    permanentRedirect(`/${canonicalCategory}/${canonicalSlug}`);
  }

  const isNews = post.contentType === "news";
  const automationServiceLink = canonicalCategory === "ai-and-automation" &&
    [
      "10-benefits-of-artificial-intelligence-essay",
      "benefits-of-artificial-intelligence-in-business",
      "ai-automation-agency-india",
    ].includes(canonicalSlug) && (
      <aside className="mt-8 rounded-xl border border-[#E3E9E7] bg-white p-5">
        <h2 className="font-bold text-[#102629]">AI automation for your business</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#42595B]">
          Planning to automate a workflow? Explore our{" "}
          <Link href="/services/ai-automation" className="font-semibold text-[#173F43] underline underline-offset-4">
            AI workflow automation services
          </Link>{" "}
          for process mapping, integrations, and custom AI agents.
        </p>
      </aside>
    );
  const allRecommended = await getRecommendedPosts(isNews ? "news" : "blog");

  // Filter related posts (exclude current, prefer same category)
  const relatedPosts = allRecommended
    .filter((item) => item?.slug && item.slug !== canonicalSlug)
    .sort((a, b) => {
      const aSameCat = a.category?.slug === canonicalCategory ? 1 : 0;
      const bSameCat = b.category?.slug === canonicalCategory ? 1 : 0;
      return bSameCat - aSameCat;
    })
    .slice(0, 6);

  const featuredImageUrl = getImageUrl(post);
  const featuredImageAlt = getImageAlt(post);
  const authorProfile = getAuthorProfile(post);
  const articleAuthor = {
    "@type": "Person",
    name: authorProfile.name,
    ...(authorProfile.name === "Amar Kumar" && {
      "@id": "https://www.kraviona.com/authors/amar-kumar#person",
      url: "https://www.kraviona.com/authors/amar-kumar",
    }),
  };
  const publishedSource = post.publishedAt || post.createdAt;
  const updatedSource = post.updatedAt;
  const publishedDate = formatDate(publishedSource) || "";
  const updatedDate =
    getDate(updatedSource) && getDate(updatedSource) !== getDate(publishedSource)
      ? formatDate(updatedSource)
      : null;
  const readingTime = post.readingTimeMinutes
    ? `${post.readingTimeMinutes} min read`
    : "Quick read";

  const articleImage = absoluteImageUrl(featuredImageUrl || "/og-image.jpg");
  const articleFaqs = Array.isArray(post.faqSchema)
    ? post.faqSchema.filter((faq) => faq?.question && faq?.answer)
    : [];

  const articleDescription = plainText(
    post.metaDescription || post.excerpt || post.content || "",
  ).substring(0, 160);
  const articleText = plainText(post.content || post.excerpt || "");
  const articleWords = articleText ? articleText.split(/\s+/).filter(Boolean) : [];
  const calculatedReadingMinutes = Math.max(1, Math.ceil(articleWords.length / 200));
  const articleTags = Array.isArray(post.tags) ? post.tags : [];
  const articleKeywords = post.focusKeywords?.length ? post.focusKeywords : articleTags;
  const postCanonical = canonicalUrl(`/${canonicalCategory}/${canonicalSlug}`);

  // ── NEWS VIEW ───────────────────────────────────────────────────────────────
  if (isNews) {
    const newsArticleSchema = {
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      "@id": `${postCanonical}#article`,
      headline: post.title,
      description: articleDescription,
      image: {
        "@type": "ImageObject",
        url: articleImage,
        width: 1200,
        height: 630,
      },
      url: postCanonical,
      datePublished: getDate(publishedSource),
      dateModified: getDate(updatedSource || publishedSource),
      articleSection: post.category?.name || "Tech News",
      keywords: articleKeywords.join(", ") || post.category?.name,
      wordCount: post.wordCount || articleWords.length || undefined,
      timeRequired: `PT${post.readingTimeMinutes || calculatedReadingMinutes}M`,
      isAccessibleForFree: post.isAccessibleForFree ?? true,
      inLanguage: "en-IN",
      isPartOf: { "@id": "https://www.kraviona.com/#website" },
      author: authorProfile.hasByline ? articleAuthor : undefined,
      publisher: { "@id": "https://www.kraviona.com/#org" },
      mainEntityOfPage: {
        "@type": "WebPage",
        "@id": postCanonical,
      },
    };

    const breadcrumbSchema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://www.kraviona.com" },
        { "@type": "ListItem", position: 2, name: "News", item: "https://www.kraviona.com/news" },
        {
          "@type": "ListItem",
          position: 3,
          name: post.category?.name || "Category",
          item: canonicalUrl(`/category/${canonicalCategory}`),
        },
        { "@type": "ListItem", position: 4, name: post.title, item: postCanonical },
      ],
    };

    return (
      <>
        <JsonLd data={newsArticleSchema} />
        <JsonLd data={breadcrumbSchema} />
        <ReadingProgress />

        <article className="min-h-screen bg-[#F5F7F6] pt-[68px] xl:pt-[80px] text-[#172426] selection:bg-[#102629] selection:text-white">
          {/* Top Editorial Nav Bar */}
          <div className="border-b border-[#E3E9E7] bg-white/95 backdrop-blur-md sticky top-[68px] xl:top-[80px] z-30 shadow-2xs">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Link
                  href="/news"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#697A7B] hover:text-[#173F43] transition-colors"
                >
                  <ArrowLeft size={14} />
                  <span>Tech Newsroom</span>
                </Link>
                <span className="text-[#E8E4DE]">|</span>
                <span className="inline-flex items-center gap-1.5 bg-[#FFF2ED] text-[#F15A35] border border-[#F15A35]/25 text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F15A35] animate-pulse" />
                  Live Dispatch
                </span>
                <span className="hidden sm:inline text-[#E8E4DE]">•</span>
                <span className="hidden sm:inline text-xs font-semibold text-[#697A7B]">
                  {post.category?.name || "Technology"}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <SocialShareButtons url={postCanonical} title={post.title} dark={false} />
              </div>
            </div>
          </div>

          {/* Unified Container for Entire News Experience */}
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
            {/* 12-Column Responsive Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              
              {/* ── Left Column: 8 Columns (Article Header + Hero Media + Body + Bio) ── */}
              <div className="lg:col-span-8 min-w-0">
                {/* Category & Timestamps */}
                <div className="flex flex-wrap items-center gap-2.5 mb-4">
                  <Link
                    href={`/category/${canonicalCategory}`}
                    className="inline-flex items-center gap-1.5 bg-[#102629] text-white text-xs font-black uppercase tracking-wider px-3 py-1 rounded-md shadow-2xs hover:bg-[#245862] transition-colors"
                  >
                    <Tag size={11} />
                    {post.category?.name || "Tech News"}
                  </Link>
                  <span className="text-[#E8E4DE] text-xs">•</span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#697A7B] font-medium">
                    <CalendarDays size={13} className="text-[#173F43]" />
                    {publishedDate}
                  </span>
                  <span className="text-[#E8E4DE] text-xs">•</span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#697A7B] font-medium">
                    <Clock size={13} className="text-[#173F43]" />
                    {readingTime}
                  </span>
                  {updatedDate && (
                    <>
                      <span className="text-[#E8E4DE] text-xs">•</span>
                      <span className="inline-flex items-center gap-1 text-[11px] bg-[#EAF3F5] text-[#173F43] px-2 py-0.5 rounded font-medium">
                        Updated: {updatedDate}
                      </span>
                    </>
                  )}
                </div>

                {/* Main News Headline (H1) */}
                <h1 className="font-[family-name:var(--font-heading)] text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-[1.18] text-[#102629] mb-5">
                  {post.title}
                </h1>

                {/* Standfirst / Excerpt */}
                {post.excerpt && (
                  <p className="text-lg sm:text-xl text-[#4A646A] leading-relaxed font-normal mb-7 border-l-3 border-[#2D6E7A] pl-4 py-1 bg-[#EAF3F5]/40 rounded-r-lg">
                    {plainText(post.excerpt)}
                  </p>
                )}

                {/* Author Byline Row */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-b border-[#E3E9E7] py-3.5 mb-8">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-full overflow-hidden bg-gray-100 flex-shrink-0 relative border-2 border-[#2D6E7A]/30">
                      {authorProfile.avatar ? (
                        <Image
                          src={authorProfile.avatar}
                          alt={authorProfile.name}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#697A7B] text-sm font-bold">
                          {authorProfile.name.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#102629]">{authorProfile.name}</span>
                        <span className="text-[10px] bg-[#102629]/10 text-[#173F43] px-2 py-0.2 rounded-full font-bold">
                          Senior Tech Desk
                        </span>
                      </div>
                      <p className="text-xs text-[#697A7B]">{authorProfile.role}</p>
                    </div>
                  </div>

                  {authorProfile.linkedin && (
                    <a
                      href={authorProfile.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E3E9E7] px-3.5 py-1 text-xs text-[#102629] font-semibold hover:border-[#2D6E7A] hover:bg-[#EAF3F5] transition-colors"
                    >
                      <Linkedin size={13} className="text-[#0077b5]" />
                      <span>{authorProfile.hasByline ? "Author" : "Publisher"}</span>
                    </a>
                  )}
                </div>

                {/* Featured Hero Media */}
                {featuredImageUrl && (
                  <div className="mb-8">
                    <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden shadow-xs border border-[#E3E9E7] bg-gray-100">
                      <Image
                        src={featuredImageUrl}
                        alt={featuredImageAlt || post.title}
                        fill
                        priority
                        sizes="(max-width: 1024px) 100vw, 850px"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#697A7B] italic mt-2 px-1">
                      <span>{featuredImageAlt || post.title}</span>
                      <span className="text-[11px] text-gray-400 not-italic">Photo: Kraviona Tech Wire</span>
                    </div>
                  </div>
                )}

                {/* Key Takeaways Box */}
                {Array.isArray(post.keyTakeaways) && post.keyTakeaways.length > 0 && (
                  <div className="rounded-2xl border border-[#2D6E7A]/20 bg-[#EAF3F5]/40 p-6 sm:p-7 mb-10 shadow-2xs">
                    <div className="flex items-center gap-2 mb-3.5">
                      <Zap size={16} className="text-[#F15A35] fill-[#C85A3C]" />
                      <h3 className="text-xs font-black uppercase tracking-widest text-[#102629]">
                        The Big Picture • Key Facts
                      </h3>
                    </div>
                    <ul className="space-y-2.5">
                      {post.keyTakeaways.map((point, i) => (
                        <li key={i} className="flex items-start gap-3 text-sm sm:text-base text-[#102629] font-medium leading-relaxed">
                          <CheckCircle2 size={17} className="text-[#173F43] shrink-0 mt-0.5" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Prose Content */}
                <div
                  className="
                    news-content prose prose-slate prose-lg max-w-none text-[#2C3E50] text-[17px] sm:text-[18px] leading-[1.8] space-y-6
                    prose-headings:font-[family-name:var(--font-heading)] prose-headings:font-extrabold prose-headings:text-[#102629] prose-headings:tracking-tight
                    prose-h2:mt-12 prose-h2:mb-4 prose-h2:border-b prose-h2:border-[#E3E9E7] prose-h2:pb-3 prose-h2:text-2xl sm:prose-h2:text-3xl
                    prose-h3:mt-8 prose-h3:mb-3 prose-h3:text-xl sm:prose-h3:text-2xl prose-h3:text-[#102629]
                    prose-p:text-[#172426] prose-p:leading-[1.8]
                    prose-a:text-[#173F43] prose-a:font-semibold hover:prose-a:text-[#F15A35] prose-a:underline decoration-[#00CBA9]/50 hover:decoration-[#F15A35]
                    prose-strong:text-[#102629] prose-strong:font-bold
                    prose-code:text-[#F15A35] prose-code:bg-white prose-code:border prose-code:border-[#E3E9E7] prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-sm prose-code:font-mono
                    prose-pre:overflow-x-auto prose-pre:rounded-2xl prose-pre:bg-[#102629] prose-pre:p-6 prose-pre:text-slate-100 prose-pre:border prose-pre:border-white/10
                    prose-blockquote:rounded-r-2xl prose-blockquote:border-l-4 prose-blockquote:border-[#00CBA9] prose-blockquote:bg-white prose-blockquote:border-y prose-blockquote:border-r prose-blockquote:border-[#E3E9E7] prose-blockquote:py-4 prose-blockquote:pl-6 prose-blockquote:pr-6 prose-blockquote:text-[#172426] prose-blockquote:italic
                    prose-img:rounded-2xl prose-img:border prose-img:border-[#E3E9E7] prose-img:shadow-sm
                  "
                  dangerouslySetInnerHTML={{ __html: post.content }}
                />

                {articleFaqs.length > 0 && (
                  <section className="mt-10 space-y-5" aria-label="Frequently asked questions">
                    <h2 className="text-2xl font-bold text-[#102629]">Frequently asked questions</h2>
                    {articleFaqs.map(({ question, answer }, index) => (
                      <div key={index} className="space-y-2">
                        <h3 className="font-semibold text-[#102629]">{plainText(question)}</h3>
                        <p className="text-[#172426]">{plainText(answer)}</p>
                      </div>
                    ))}
                  </section>
                )}

                {automationServiceLink}

                {/* Article Tags */}
                {articleTags.length > 0 && (
                  <div className="mt-12 pt-6 border-t border-[#E3E9E7] flex flex-wrap gap-2 items-center">
                    <span className="text-xs text-[#697A7B] font-bold uppercase tracking-wider mr-2">
                      Topic Tags:
                    </span>
                    {articleTags.map((tag) => (
                      <span
                        key={tag}
                        className="text-xs font-semibold bg-white border border-[#E3E9E7] text-[#2C3E50] px-3.5 py-1 rounded-full hover:border-[#2D6E7A] hover:text-[#173F43] transition-colors"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* In-Article Editorial Services Banner */}
                <div className="my-12 rounded-2xl border border-[#2D6E7A]/20 bg-gradient-to-r from-[#EAF3F5] via-[#FEFCF9] to-[#F7F5F1] p-6 sm:p-7 shadow-2xs">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
                    <div className="space-y-1.5">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#F15A35] bg-[#F15A35]/10 border border-[#F15A35]/20 px-2.5 py-0.5 rounded-full">
                        <Compass size={11} />
                        Kraviona Engineering & Advisory
                      </span>
                      <h3 className="text-lg font-extrabold text-[#102629]">
                        Implementing Next-Gen Web Architecture or Custom AI?
                      </h3>
                      <p className="text-xs sm:text-sm text-[#697A7B] max-w-lg leading-relaxed">
                        Kraviona engineers high-performance Next.js systems, fixes crawl budget & technical SEO at scale, and automates workflows with custom AI agents.
                      </p>
                    </div>
                    <div className="flex flex-wrap sm:flex-col gap-2 shrink-0 w-full sm:w-auto">
                      <Link
                        href="/services"
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#102629] px-4 py-2.5 text-xs font-bold text-white shadow-2xs hover:bg-[#245862] transition-colors"
                      >
                        <span>Explore Services</span>
                        <ArrowRight size={13} />
                      </Link>
                      <Link
                        href="/contact"
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-white border border-[#E3E9E7] px-4 py-2 text-xs font-bold text-[#102629] hover:bg-[#F5F7F6] transition-colors"
                      >
                        <span>Book Tech Roadmap</span>
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Verified Standards Card */}
                <div className="rounded-2xl border border-[#E3E9E7] bg-[#F5F7F6] p-5 my-8 flex items-start gap-3.5 text-xs text-[#697A7B]">
                  <ShieldCheck size={20} className="text-[#173F43] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-[#102629] uppercase tracking-wider text-[11px] mb-0.5">
                      Corrections
                    </p>
                    <p className="leading-relaxed text-[#697A7B]">
                      For a correction, send the article title, the disputed passage and the supporting source to contact@kraviona.com.
                    </p>
                  </div>
                </div>

                {/* Author Bio Box */}
                <div className="rounded-2xl border border-[#E3E9E7] bg-white p-6 sm:p-7 my-8 flex flex-col sm:flex-row items-start sm:items-center gap-5 shadow-2xs">
                  <div className="relative h-16 w-16 rounded-full overflow-hidden shrink-0 border-2 border-[#2D6E7A]/30">
                    {authorProfile.avatar ? (
                      <Image src={authorProfile.avatar} alt={authorProfile.name} fill className="object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-[#102629] text-white font-bold text-lg">
                        {authorProfile.name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="text-base font-bold text-[#102629]">{authorProfile.name}</h4>
                      <span className="text-[10px] font-bold bg-[#102629]/10 text-[#173F43] px-2 py-0.5 rounded-full">
                        {authorProfile.hasByline ? "Author" : "Publisher"}
                      </span>
                    </div>
                    <p className="text-xs text-[#697A7B] leading-relaxed mb-3">{authorProfile.bio}</p>
                    {authorProfile.linkedin && (
                      <a
                        href={authorProfile.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#173F43] hover:underline"
                      >
                        <Linkedin size={13} />
                        <span>Connect with {authorProfile.name} on LinkedIn</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* Social Share Bar */}
                <div className="p-4 rounded-xl bg-white border border-[#E3E9E7] flex flex-wrap items-center justify-between gap-4">
                  <span className="text-xs font-bold text-[#102629]">
                    Share this tech dispatch with your network:
                  </span>
                  <SocialShareButtons url={postCanonical} title={post.title} dark={false} />
                </div>

                {/* Reader Response / Engagement */}
                <div className="mt-10 pt-8 border-t border-[#E3E9E7]">
                  <BlogEngagement blog={post} />
                </div>
              </div>

              {/* ── Right Column: 4 Columns Sticky Sidebar (self-start ensures it stays sticky!) ── */}
              <aside className="lg:col-span-4 sticky top-24 space-y-6 self-start">
                <BlogSidebar post={post} relatedPosts={relatedPosts} dark={false} />
              </aside>

            </div>

            {/* ── Below Article: Related Tech Dispatches ── */}
            {relatedPosts.length > 0 && (
              <section className="mt-16 pt-12 border-t border-[#E3E9E7]">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <p className="text-xs font-black uppercase tracking-widest text-[#F15A35]">
                      Keep Reading • Kraviona Tech Wire
                    </p>
                    <h2 className="font-[family-name:var(--font-heading)] text-2xl sm:text-3xl font-extrabold text-[#102629] mt-1">
                      Related Tech Dispatches
                    </h2>
                  </div>
                  <Link
                    href="/news"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#173F43] hover:text-[#F15A35] transition-colors"
                  >
                    <span>View all news</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {relatedPosts.slice(0, 3).map((item) => (
                    <NewsCard key={item.slug} post={item} />
                  ))}
                </div>
              </section>
            )}

            {/* ── Kraviona Engineering Solutions Spotlight (Tasteful 3-card grid) ── */}
            <section className="mt-16 rounded-3xl border border-[#E3E9E7] bg-gradient-to-b from-[#F7F5F1] to-[#FEFCF9] p-8 sm:p-10">
              <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#F15A35] bg-[#F15A35]/10 border border-[#F15A35]/20 px-2.5 py-0.5 rounded-full">
                    Kraviona Tech Solutions
                  </span>
                  <h2 className="font-[family-name:var(--font-heading)] text-2xl sm:text-3xl font-extrabold text-[#102629] mt-2">
                    Enterprise Engineering & Growth Services
                  </h2>
                  <p className="text-xs sm:text-sm text-[#697A7B] mt-1 max-w-xl">
                    We design, build, and optimize high-velocity software, search platforms, and autonomous AI agents.
                  </p>
                </div>
                <Link
                  href="/services"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#173F43] hover:text-[#F15A35] transition-colors"
                >
                  <span>Explore all services</span>
                  <ArrowRight size={13} />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <Link
                  href="/services/mern-stack-development"
                  className="group rounded-2xl bg-white border border-[#E3E9E7] p-5 shadow-2xs hover:border-[#2D6E7A]/60 hover:shadow-xs transition-all"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#102629]/10 text-[#173F43] mb-4 group-hover:bg-[#102629] group-hover:text-white transition-colors">
                    <Compass size={18} />
                  </div>
                  <h3 className="font-bold text-base text-[#102629] group-hover:text-[#173F43] transition-colors">
                    MERN & Next.js Systems
                  </h3>
                  <p className="text-xs text-[#697A7B] mt-1.5 leading-relaxed">
                    Scalable full-stack web applications with Next.js App Router, Node.js APIs, and high-concurrency databases.
                  </p>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#173F43] mt-4">
                    Learn more →
                  </span>
                </Link>

                <Link
                  href="/services/technical-seo"
                  className="group rounded-2xl bg-white border border-[#E3E9E7] p-5 shadow-2xs hover:border-[#2D6E7A]/60 hover:shadow-xs transition-all"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F15A35]/10 text-[#F15A35] mb-4 group-hover:bg-[#F15A35] group-hover:text-white transition-colors">
                    <Tag size={18} />
                  </div>
                  <h3 className="font-bold text-base text-[#102629] group-hover:text-[#F15A35] transition-colors">
                    Technical SEO & Speed
                  </h3>
                  <p className="text-xs text-[#697A7B] mt-1.5 leading-relaxed">
                    Core Web Vitals optimization, crawl budget audits, rich schema markup, and indexing diagnostics.
                  </p>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#F15A35] mt-4">
                    Learn more →
                  </span>
                </Link>

                <Link
                  href="/services/ai-automation"
                  className="group rounded-2xl bg-white border border-[#E3E9E7] p-5 shadow-2xs hover:border-[#2D6E7A]/60 hover:shadow-xs transition-all"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#102629]/10 text-[#173F43] mb-4 group-hover:bg-[#102629] group-hover:text-white transition-colors">
                    <Zap size={18} />
                  </div>
                  <h3 className="font-bold text-base text-[#102629] group-hover:text-[#173F43] transition-colors">
                    AI Agents & Automation
                  </h3>
                  <p className="text-xs text-[#697A7B] mt-1.5 leading-relaxed">
                    Custom LLM integrations, document intelligence, automated CRM pipelines, and intelligent chatbots.
                  </p>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#173F43] mt-4">
                    Learn more →
                  </span>
                </Link>
              </div>

              {/* Consultation Strip */}
              <div className="mt-8 pt-6 border-t border-[#E3E9E7] flex flex-col sm:flex-row items-center justify-between gap-4">
                <p className="text-xs text-[#697A7B]">
                  Need a custom technical roadmap? Speak directly with our lead architects.
                </p>
                <a
                  href="https://wa.me/919608553167?text=Hi%20Kraviona%20team%2C%20I%20am%20interested%20in%20discussing%20a%20project."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-4 py-2 text-xs font-bold text-slate-900 shadow-2xs hover:bg-[#20bd5a] transition-all"
                >
                  <PhoneCall size={13} />
                  <span>Chat on WhatsApp</span>
                </a>
              </div>
            </section>

          </div>
        </article>
      </>
    );
  }

  // ── BLOG / IN-DEPTH ARTICLE VIEW ──────────────────────────────────────────
  const uploadedBannerImageUrl =
    typeof post.bannerImage === "string"
      ? post.bannerImage
      : post.bannerImage?.url || "";
  const uploadedBannerImageAlt =
    typeof post.bannerImage === "object" ? post.bannerImage?.altText || "" : "";
  const heroImageUrl = uploadedBannerImageUrl || featuredImageUrl;
  const heroImageAlt = uploadedBannerImageUrl
    ? uploadedBannerImageAlt
    : featuredImageAlt;

  const bannerExcerpt = articleExcerpt(post, 240);

  const Byline = authorProfile.name === "Amar Kumar" ? Link : "span";
  const bylineProps = Byline === Link ? { href: "/authors/amar-kumar" } : {};
  const authorSocials = [
    {
      name: "LinkedIn",
      href: authorProfile.linkedin,
      icon: Linkedin,
    },
    {
      name: "Email",
      href: authorProfile.email ? `mailto:${authorProfile.email}` : "",
      icon: Mail,
    },
  ].filter((item) => item.href);

  const faqItems = articleFaqs.map(({ question, answer }) => ({
    "@type": "Question",
    name: plainText(question),
    acceptedAnswer: {
      "@type": "Answer",
      text: plainText(answer),
    },
  }));

  const supportedArticleType = getArticleSchemaType(post);
  const generatedArticleSchema = {
    "@context": "https://schema.org",
    "@type": supportedArticleType,
    "@id": `${postCanonical}#article`,
    headline: post.title,
    name: post.title,
    description: articleDescription,
    image: {
      "@type": "ImageObject",
      url: articleImage,
      width: 1200,
      height: 630,
    },
    url: postCanonical,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": postCanonical,
    },
    datePublished: getDate(publishedSource),
    dateModified: getDate(updatedSource || publishedSource),
    articleSection: post.category?.name || "Web Development",
    keywords: articleKeywords.join(", ") || post.category?.name,
    wordCount: post.wordCount || articleWords.length || undefined,
    timeRequired: `PT${post.readingTimeMinutes || calculatedReadingMinutes}M`,
    isAccessibleForFree: post.isAccessibleForFree ?? true,
    inLanguage: "en-IN",
    isPartOf: { "@id": "https://www.kraviona.com/#website" },
    author: authorProfile.hasByline ? articleAuthor : undefined,
    publisher: { "@id": "https://www.kraviona.com/#org" },
  };

  const blogBreadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://www.kraviona.com" },
      {
        "@type": "ListItem",
        position: 2,
        name: post.category?.name || "Category",
        item: `https://www.kraviona.com/category/${canonicalCategory}`,
      },
      { "@type": "ListItem", position: 3, name: post.title, item: postCanonical },
    ],
  };

  const faqPageSchema =
    faqItems.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "@id": `${postCanonical}#faq`,
          mainEntity: faqItems,
        }
      : null;

  return (
    <>
      <JsonLd data={normalizeStructuredData(generatedArticleSchema)} />
      <JsonLd data={normalizeStructuredData(blogBreadcrumbs)} />
      {faqPageSchema && <JsonLd data={normalizeStructuredData(faqPageSchema)} />}
      <ReadingProgress />

      <div className="min-h-screen bg-[#F7FAFA]">
        {/* Blog Hero Banner */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#1A2E33] via-[#243F45] to-[#0A2024] px-4 pb-16 pt-28 text-white sm:px-6 sm:pb-20 sm:pt-32 lg:px-8 shadow-md">
          {heroImageUrl && (
            <div className="absolute inset-0 -z-0">
              <Image
                src={heroImageUrl}
                alt={heroImageAlt || post.title}
                fill
                priority
                sizes="100vw"
                className="object-cover opacity-20 blur-[1px]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A2024] via-[#1A2E33]/85 to-[#1A2E33]/90" />
            </div>
          )}

          <div className="relative z-10 mx-auto max-w-7xl">
            {/* Breadcrumb Navigation */}
            <nav
              aria-label="Breadcrumb"
              className="mb-6 flex flex-wrap items-center gap-2 text-xs font-semibold text-white/70"
            >
              <Link href="/" className="hover:text-white transition-colors">
                Home
              </Link>
              <span className="text-white/40">/</span>
              <Link
                href={`/category/${canonicalCategory}`}
                className="hover:text-white capitalize transition-colors"
              >
                {post.category?.name || "Category"}
              </Link>
              <span className="text-white/40">/</span>
              <span className="truncate text-white/50 max-w-[280px]">
                {post.title}
              </span>
            </nav>

            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div className="inline-flex flex-wrap items-center gap-2.5">
                <Link
                  href={`/category/${canonicalCategory}`}
                  className="rounded-full bg-[#E8622A] px-3.5 py-1 text-xs font-black uppercase tracking-wider text-white hover:bg-[#d43d23] shadow-md shadow-[#E8622A]/20 transition-colors"
                >
                  {post.category?.name || "Technical Guide"}
                </Link>
                <span className="text-white/40 text-xs">•</span>
                <span className="inline-flex items-center gap-1.5 text-xs text-white/80">
                  <CalendarDays size={13} className="text-[#FF8E5C]" />
                  {publishedDate}
                </span>
                <span className="text-white/40 text-xs">•</span>
                <span className="inline-flex items-center gap-1.5 text-xs text-white/80">
                  <Clock size={13} className="text-[#FF8E5C]" />
                  {readingTime}
                </span>
              </div>

              <SocialShareButtons url={postCanonical} title={post.title} dark={true} />
            </div>

            <h1 className="text-3xl font-black tracking-tight sm:text-4xl md:text-5xl lg:text-6xl text-white leading-[1.14] mb-3 max-w-5xl">
              {post.title}
            </h1>

            <div className="flex flex-wrap items-center gap-2 text-xs text-white/75 mb-6 font-medium">
              <span>Published: {publishedDate}</span>
              <span className="text-white/40">•</span>
              {updatedDate && <span>Last updated: {updatedDate}</span>}
            </div>

            {bannerExcerpt && (
              <p className="text-base sm:text-lg lg:text-xl text-white/85 leading-relaxed max-w-3xl mb-8">
                {bannerExcerpt}
              </p>
            )}

            {/* Author info bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-6 max-w-5xl">
              <div className="flex items-center gap-3.5">
                <Byline {...bylineProps} className="w-12 h-12 rounded-full overflow-hidden bg-white/10 flex-shrink-0 relative border-2 border-[#E8622A]/60 block hover:opacity-90 transition-opacity">
                  {authorProfile.avatar ? (
                    <Image
                      src={authorProfile.avatar}
                      alt={authorProfile.name}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white font-black text-base">
                      {authorProfile.name.charAt(0)}
                    </div>
                  )}
                </Byline>
                <div>
                  <div className="flex items-center gap-2">
                    <Byline {...bylineProps} className="text-sm sm:text-base font-bold text-white hover:text-[#FF8E5C] transition-colors">{authorProfile.name}</Byline>

                  </div>
                  <p className="text-xs text-white/70">{authorProfile.hasByline ? authorProfile.role : "Publisher"}</p>
                </div>
              </div>

              {authorSocials.length > 0 && (
                <div className="flex items-center gap-2">
                  {authorSocials.map((social) => {
                    const Icon = social.icon;
                    return (
                      <a
                        key={social.name}
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full bg-white/10 p-2.5 text-white/80 hover:bg-white/25 hover:text-white transition-colors"
                        aria-label={social.name}
                      >
                        <Icon size={16} />
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 2-Column Grid: Main Content + Sticky Sidebar */}
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left: Article Body */}
            <div className="lg:col-span-8">
              {featuredImageUrl && (
                <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden mb-10 shadow-lg border border-gray-200">
                  <Image
                    src={featuredImageUrl}
                    alt={featuredImageAlt || post.title}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 850px"
                    className="object-cover"
                  />
                </div>
              )}

              <BlogDetailPage blog={post} />

              {automationServiceLink || <ArticleServiceBridge post={post} />}

              <div className="mt-12 pt-8 border-t border-gray-200">
                <BlogEngagement blog={post} />
              </div>
            </div>

            {/* Right: Sticky Sidebar with Services & Discovery Leads */}
            <aside className="lg:col-span-4 lg:sticky lg:top-20">
              <BlogSidebar post={post} relatedPosts={relatedPosts} dark={false} />
            </aside>
          </div>
        </div>

        {/* Full-Width Services Showcase Section */}
        <ServicesShowcaseSection dark={false} />

        {/* Related Insights Grid */}
        {relatedPosts.length > 0 && (
          <section className="border-t border-gray-200 bg-white py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="mb-8 flex items-center justify-between">
                <div>
                  <p className="text-xs font-black uppercase tracking-widest text-[#E8622A]">
                    Related Insights
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-black text-[#1A2E33] mt-1">
                    Continue Reading
                  </h2>
                </div>
                <Link
                  href="/blog"
                  className="text-xs font-bold text-[#E8622A] hover:underline"
                >
                  View all articles & guides →
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {relatedPosts.slice(0, 3).map((item) => (
                  <PostCard key={item.slug} post={item} />
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
      <BlogPushSubscribe />
    </>
  );
}
