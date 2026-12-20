import DeferredHomeSections from "@/components/Home/DeferredHomeSections";
import { API_URL } from "@/utils/api";
import { getDynamicPage } from "@/lib/pagesApi";
import { getPublicSiteSeoSettings, resolveSiteRobots } from "@/lib/siteSettings";
import { normalizePublicContact } from "@/lib/publicContact";
import HeroSection from "@/components/Home/HeroSection";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { SITE_URL, SITE_TWITTER, DEFAULT_OG_IMAGE, defaultRobots } from "@/app/seoConfig.js";

import { buyerFaqs } from "@/lib/buyerFaqs";

export const revalidate = 3600;

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: buyerFaqs.map(({ question, answer }) => ({
    "@type": "Question",
    name: question,
    acceptedAnswer: { "@type": "Answer", text: answer },
  })),
};

// JSON-LD: WebPage Schema
const homePageSchema = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": "https://www.kraviona.com/#webpage",
  url: "https://www.kraviona.com",
  name: "Kraviona — AI Agents, Custom Software & Technical SEO",
  isPartOf: { "@id": "https://www.kraviona.com/#website" },
  about: { "@id": "https://www.kraviona.com/#org" },
  description:
    "Kraviona builds intelligent software, custom AI agents, SaaS products, and automated digital systems that help businesses innovate and scale.",
  breadcrumb: {
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://www.kraviona.com",
      },
    ],
  },
};

// JSON-LD: Service schema for homepage
const serviceListSchema = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Kraviona AI-First Technology & Software Services",
  description:
    "AI agents, workflow automation, custom software, SaaS development, and technical SEO by Kraviona.",
  url: "https://www.kraviona.com/services",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      item: {
        "@type": "Service",
        name: "AI & Automation Solutions",
        description:
          "Autonomous cognitive AI agents, multi-step LLM workflows, process automation, and intelligent RAG knowledge assistants.",
        provider: { "@id": "https://www.kraviona.com/#org" },
        url: "https://www.kraviona.com/services/ai-automation",
        areaServed: "IN",
      },
    },
    {
      "@type": "ListItem",
      position: 2,
      item: {
        "@type": "Service",
        name: "AI-Ready Web & Custom Software Development",
        description:
          "Full-stack web applications and custom software built with Next.js, React, Node.js, and Python with AI readiness from day one.",
        provider: { "@id": "https://www.kraviona.com/#org" },
        url: "https://www.kraviona.com/services/mern-stack-development",
        areaServed: "IN",
      },
    },
    {
      "@type": "ListItem",
      position: 3,
      item: {
        "@type": "Service",
        name: "SaaS & Intelligent Software Products",
        description:
          "Cloud-native SaaS products, AI SaaS MVPs, multi-tenant architectures, and scalable subscription systems.",
        provider: { "@id": "https://www.kraviona.com/#org" },
        url: "https://www.kraviona.com/services/saas-development",
        areaServed: "IN",
      },
    },
    {
      "@type": "ListItem",
      position: 4,
      item: {
        "@type": "Service",
        name: "Technical SEO, AEO & Generative Engine Optimization",
        description:
          "Advanced optimization for Google, Perplexity, and ChatGPT search with structured data, Core Web Vitals, and AI crawlability.",
        provider: { "@id": "https://www.kraviona.com/#org" },
        url: "https://www.kraviona.com/services/technical-seo",
        areaServed: "IN",
      },
    },
  ],
};

// ─── Homepage Metadata ────────────────────────────────────────────────────────
export async function generateMetadata() {
  const [dynamicPage, siteSettings] = await Promise.all([
    getDynamicPage("home"),
    getPublicSiteSeoSettings(),
  ]);
  const seo = dynamicPage?.seo || {};
  const globalSeo = siteSettings?.seoSettings || {};

  const title =
    seo.metaTitle ||
    globalSeo.siteTitleDefault ||
    "AI Software Development Company in Delhi NCR | Kraviona";
  const description =
    seo.metaDescription ||
    globalSeo.metaDescription ||
    "Compare MERN development, Next.js, technical SEO and workflow automation from Kraviona Tech Solutions in East Delhi. See delivery steps and scope questions.";
  const canonical = seo.canonicalUrl || SITE_URL;
  const ogImage = seo.ogImage || globalSeo.ogImage || DEFAULT_OG_IMAGE;
  const siteBrandName = globalSeo.siteName || "Kraviona";
  const twitterHandle = globalSeo.twitterHandle || SITE_TWITTER;

  return {
    title: { absolute: title },
    description,
    authors: [{ name: siteBrandName, url: SITE_URL }],
    creator: siteBrandName,
    publisher: siteBrandName,
    alternates: { canonical },
    openGraph: {
      type: "website",
      locale: "en_IN",
      url: canonical,
      title: seo.ogTitle || globalSeo.ogTitle || title,
      description: seo.ogDescription || globalSeo.ogDescription || description,
      siteName: siteBrandName,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: `${siteBrandName} — AI-First Technology & Digital Solutions Company`,
        },
      ],
    },
    twitter: {
      card: seo.twitterCard || "summary_large_image",
      site: twitterHandle,
      creator: twitterHandle,
      title: seo.twitterTitle || globalSeo.ogTitle || title,
      description: seo.twitterDescription || globalSeo.ogDescription || description,
      images: [ogImage],
    },
    robots: resolveSiteRobots(globalSeo, defaultRobots, Boolean(seo.noIndex)),
  };
}

async function getLatestPosts() {
  try {
    const response = await fetch(`${API_URL}/public/posts?page=1&limit=3`, {
      next: { revalidate: 3600, tags: ["posts"] },
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return [];
    const json = await response.json();
    const posts = Array.isArray(json?.data) ? json.data : [];
    return normalizePublicContact(posts.filter((post) => post?.slug).slice(0, 3));
  } catch {
    return [];
  }
}

const Home = async () => {
  const latestPosts = await getLatestPosts();
  const latestPostsSchema = latestPosts.length
    ? {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "Latest Kraviona articles",
        itemListElement: latestPosts.map((post, index) => {
          const cat = post.category?.slug || (post.contentType === "news" ? "news" : "blog");
          return {
            "@type": "ListItem",
            position: index + 1,
            url: `https://www.kraviona.com/${cat}/${post.slug}`,
            name: post.title,
          };
        }),
      }
    : null;

  return (
    <>
      {/* Structured Data */}
      <JsonLd
        data={[homePageSchema, serviceListSchema, faqSchema, latestPostsSchema].filter(Boolean)}
      />

      {/* Page Sections */}
      <HeroSection />

      {/* ── SEO Content Block ── */}
      <section className="py-20 bg-[#FEFCF9]" aria-label="About our services">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-start">
            <div>
              <div className="flex items-center gap-3 mb-5">
                <span className="w-10 h-[2px] bg-[#B54629]" />
                <span className="text-[#B54629] font-bold uppercase tracking-[0.18em] text-xs">
                  Who We Are
                </span>
              </div>
              <h2 className="font-heading text-3xl md:text-4xl font-bold text-[#1A3840] leading-tight mb-5">
                Kraviona Tech Solutions at a glance
              </h2>
              <p className="mb-6 text-lg leading-relaxed text-brand-muted">
                We are a MERN stack development and technical SEO agency based in East Delhi, India.
                We work with founders building a first product and teams fixing slow websites,
                manual handoffs or pages that search engines struggle to find.
              </p>
              <h3 className="mb-3 text-xl font-bold">From a brief to a working release</h3>
              <ol className="mb-6 list-decimal space-y-3 pl-5 leading-relaxed">
                <li><strong>Define the task.</strong> For a customer portal, identify who can see each record and what a customer should be able to change.</li>
                <li><strong>Build a complete workflow.</strong> Connect a React screen to a Node.js and Express API backed by MongoDB. Test what happens when a record is missing or access is denied.</li>
                <li><strong>Check the release.</strong> For public pages, compare the rendered title, canonical URL and sitemap entry. For private screens, verify permissions with separate test accounts.</li>
              </ol>
              <p className="mb-6 leading-relaxed">
                This site uses Next.js for public pages. Its sitemap and page metadata share URL
                helpers so the same article can be checked in both places. A useful handover
                includes a way to repeat checks like these after a change.
              </p>
              <p className="mb-6 leading-relaxed">
                Choose a service to see its deliverables. Confirm the agreed scope, third-party costs,
                migration and post-launch support in writing before scheduling a release.
              </p>
              <Link
                href="/about"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#B54629] text-white font-bold rounded-[6px] hover:bg-[#9C3B21] transition-all duration-300 text-sm shadow-sm"
              >
                Learn About Kraviona
                <svg
                  className="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M14 5l7 7m0 0l-7 7m7-7H3"
                  />
                </svg>
              </Link>
            </div>

            <div className="space-y-6">
              <div className="flex items-center gap-3 mb-5">
                <span className="w-10 h-[2px] bg-[#2D6E7A]" />
                <span className="text-[#2D6E7A] font-bold uppercase tracking-[0.18em] text-xs">
                  Choose a service
                </span>
              </div>
              {[
                {
                  title: "IT & Technology Services",
                  desc: "AI-ready web development, custom software engineering, mobile apps, enterprise applications, and cloud backend systems.",
                  href: "/services/web-development",
                },
                {
                  title: "AI & Automation Solutions",
                  desc: "Autonomous AI agents, conversational chatbots, generative AI integrations, workflow automation, and RAG knowledge assistants.",
                  href: "/services/ai-automation",
                },
                {
                  title: "SaaS & Software Products",
                  desc: "Full-lifecycle SaaS development, AI SaaS MVPs, cloud-based software architectures, multi-tenant systems, and subscription platforms.",
                  href: "/services/saas-development",
                },
                {
                  title: "E-commerce Solutions",
                  desc: "AI-powered e-commerce development, intelligent product recommendations, store automation, payment integrations, and marketplace growth.",
                  href: "/services/ecommerce-development-marketing",
                },
                {
                  title: "Digital Marketing Services",
                  desc: "Answer Engine Optimization (AEO), Generative Engine Optimization (GEO), technical SEO, schema graphs, and data-driven performance growth.",
                  href: "/services/technical-seo",
                },
                {
                  title: "Enterprise API & System Integration",
                  desc: "RESTful and GraphQL APIs, cognitive AI model endpoints, secure cloud infrastructure, and microservices connecting enterprise workflows.",
                  href: "/services/api-development",
                },
              ].map((service, i) => (
                <Link
                  key={i}
                  href={service.href}
                  className="group flex gap-4 p-5 bg-[#FEFCF9] border border-[#E8E4DE] rounded-[12px] hover:border-[#2D6E7A]/40 hover:shadow-[0_4px_20px_rgba(45,110,122,0.08)] transition-all duration-300"
                >
                  <div className="flex-shrink-0 w-10 h-10 rounded-[8px] bg-[#EAF3F5] flex items-center justify-center mt-0.5">
                    <span className="text-[#2D6E7A] font-bold text-sm">
                      0{i + 1}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-[#1A3840] mb-1 group-hover:text-[#C85A3C] transition-colors">
                      {service.title}
                    </h3>
                    <p className="text-[#5A7A82] text-sm leading-relaxed">
                      {service.desc}
                    </p>
                  </div>
                </Link>
              ))}
              <Link
                href="/services"
                className="inline-flex items-center gap-2 text-[#2D6E7A] font-bold hover:text-[#C85A3C] transition-colors text-sm"
              >
                View All Services →
              </Link>
            </div>
          </div>
        </div>
      </section>

      <DeferredHomeSections initialPosts={latestPosts} />
    </>
  );
};

export default Home;
