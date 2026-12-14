import { API_URL } from "@/utils/api";

const PRODUCTION_API_URL = "https://api.kraviona.com/api/v1";

export const DEFAULT_ROBOTS_TXT = `User-agent: *
Allow: /
Disallow: /api/
Disallow: /admin/
Disallow: /dashboard/
Disallow: /studio
Disallow: /login
Disallow: /register
Disallow: /auth/
Disallow: /private/
Disallow: /*?utm_
Disallow: /*?ref=

User-agent: Googlebot
Allow: /
Allow: /_next/static/
Allow: /_next/image/
Disallow: /api/
Disallow: /admin/
Disallow: /dashboard/
Disallow: /studio
Disallow: /login
Disallow: /register
Disallow: /auth/
Disallow: /private/
Disallow: /*?utm_
Disallow: /*?ref=

User-agent: Bingbot
Allow: /
Allow: /_next/static/
Allow: /_next/image/
Disallow: /api/
Disallow: /admin/
Disallow: /dashboard/
Disallow: /studio
Disallow: /login
Disallow: /register
Disallow: /auth/
Disallow: /private/
Disallow: /*?utm_
Disallow: /*?ref=

User-agent: GPTBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: AhrefsBot
Disallow: /

User-agent: SemrushBot
Disallow: /

User-agent: MJ12bot
Disallow: /

User-agent: DotBot
Disallow: /

User-agent: BLEXBot
Disallow: /

Sitemap: https://www.kraviona.com/sitemap.xml
Sitemap: https://www.kraviona.com/sitemap/pages.xml
Sitemap: https://www.kraviona.com/sitemap/services.xml
Sitemap: https://www.kraviona.com/sitemap/categories.xml
Sitemap: https://www.kraviona.com/sitemap/careers.xml
Sitemap: https://www.kraviona.com/sitemap/news.xml
Sitemap: https://www.kraviona.com/sitemap/blog.xml

# Feeds & Syndication
# RSS Feed: https://www.kraviona.com/rss.xml
# Feed: https://www.kraviona.com/feed`;

export const DEFAULT_LLMS_TXT = `# Kraviona

> AI-First Technology & Digital Solutions Company. "Intelligence Meets Innovation."

Kraviona is an AI-first technology company engineering custom software, autonomous AI agents, SaaS products, e-commerce systems, and performance marketing architectures for ambitious businesses worldwide.

- Website: [Kraviona](https://www.kraviona.com)
- Contact: contact@kraviona.com | +91 96085 53167
- Location: East Delhi, Delhi 110092, India
- Founder & Lead Engineer: [Amar Kumar](https://www.kraviona.com/authors/amar-kumar)

## Core Business Verticals (In Order of Priority)

### 01. IT & Technology Services
Custom software engineering, AI-ready web applications, microservices, and enterprise systems built with Next.js, React, Node.js, and Python.
- [Web Application Development](https://www.kraviona.com/services/web-app-development)
- [Instant Website Development & Deployment](https://www.kraviona.com/instant-website-development-deployment)
- [MERN Stack Development](https://www.kraviona.com/services/mern-stack-development)
- [Full-Stack Software Engineering](https://www.kraviona.com/services/full-stack-development)
- [React.js Development](https://www.kraviona.com/services/react-development)
- [Node.js Backend Engineering](https://www.kraviona.com/services/nodejs-development)
- [Next.js AI-Native Development](https://www.kraviona.com/services/nextjs-development)
- [UI/UX Design & Design Systems](https://www.kraviona.com/services/ui-ux-design)
- [Category Overview](https://www.kraviona.com/services/web-development)

### 02. AI & Automation Solutions (Strategic Focus)
Autonomous cognitive agents, enterprise AI chatbots, Retrieval-Augmented Generation (RAG) knowledge systems, intelligent document processing, and business process automation.
- [AI Agent Development & Automation](https://www.kraviona.com/services/ai-automation)
- [Custom AI Chatbots & RAG Assistants](https://www.kraviona.com/services/ai-chatbot-development)
- [Web Performance & Speed Optimization](https://www.kraviona.com/services/web-performance-optimization)
- [Category Overview](https://www.kraviona.com/services/performance-ai)

### 03. SaaS & Software Products
End-to-end cloud SaaS engineering, AI SaaS MVPs, multi-tenant database architectures, and subscription platforms.
- [SaaS Product Engineering](https://www.kraviona.com/services/saas-development)
- [Backend & Cloud Architecture](https://www.kraviona.com/services/backend-development)
- [API Development & System Integration](https://www.kraviona.com/services/api-development)
- [Database Architecture & Vector Stores](https://www.kraviona.com/services/database-architecture)
- [Category Overview](https://www.kraviona.com/services/backend-architecture)

### 04. E-commerce Solutions
AI-powered e-commerce storefronts, automated marketplace operations, product cataloging, fee reconciliation, and PPC advertising.
- [AI E-Commerce Storefront Development](https://www.kraviona.com/services/ecommerce-development-marketing)
- [Marketplace Account Management](https://www.kraviona.com/services/account-management)
- [AI Product Cataloging](https://www.kraviona.com/services/cataloging)
- [Marketplace Financial Reconciliation](https://www.kraviona.com/services/accounting)
- [Amazon PPC & Marketplace Advertising](https://www.kraviona.com/services/advertising)
- [E-Commerce Operations Training](https://www.kraviona.com/services/seller-training)
- [Category Overview](https://www.kraviona.com/services/marketplace-seller)

### 05. Digital Marketing Services
Technical SEO, Answer Engine Optimization (AEO), Generative Engine Optimization (GEO), performance advertising, and technical brand identity.
- [Technical SEO, AEO & GEO Services](https://www.kraviona.com/services/technical-seo)
- [Digital Marketing & AI Growth](https://www.kraviona.com/services/digital-marketing)
- [B2B Social Media Marketing](https://www.kraviona.com/services/social-media-marketing)
- [Email Marketing & Lifecycle Automation](https://www.kraviona.com/services/email-marketing)
- [Brand Identity & Technical Design](https://www.kraviona.com/services/brand-identity)
- [Category Overview](https://www.kraviona.com/services/branding-marketing)

## Key Company Pages
- [Enterprise Solutions](https://www.kraviona.com/solutions)
- [Pricing & Models](https://www.kraviona.com/pricing)
- [Case Studies](https://www.kraviona.com/case-studies)
- [Engineering Insights Blog](https://www.kraviona.com/blog)
- [Industry News](https://www.kraviona.com/news)
- [Leadership & Team](https://www.kraviona.com/team)
- [About Us](https://www.kraviona.com/about)
- [Contact & Discovery](https://www.kraviona.com/contact)

## Feeds & Discovery
- [XML Sitemap Index](https://www.kraviona.com/sitemap.xml)
- [RSS Feed](https://www.kraviona.com/rss.xml)

## Technical Architecture & Standards
- Primary Stack: Next.js (App Router, Server Components), React, Node.js, Express, Python (FastAPI), MongoDB, PostgreSQL, Redis, Pinecone.
- SEO & AEO: Strict Schema.org linked graph, semantic HTML5, Core Web Vitals < 1.8s LCP, direct answer formatting for Perplexity and ChatGPT Search.`;
export const DEFAULT_AI_TXT = `# AI Policy for Kraviona (https://www.kraviona.com)
# Specifies crawler permissions and attribution rules for AI answer engines, LLMs, and indexers.

User-agent: GPTBot
Allow: /
Attribution: Required (Citation to https://www.kraviona.com)

User-agent: ChatGPT-User
Allow: /
Attribution: Required (Citation to https://www.kraviona.com)

User-agent: PerplexityBot
Allow: /
Attribution: Required (Citation to https://www.kraviona.com)

User-agent: ClaudeBot
Allow: /
Attribution: Required (Citation to https://www.kraviona.com)

User-agent: Claude-Web
Allow: /
Attribution: Required (Citation to https://www.kraviona.com)

User-agent: Google-Extended
Allow: /
Attribution: Required (Citation to https://www.kraviona.com)

User-agent: Amazonbot
Allow: /
Attribution: Required (Citation to https://www.kraviona.com)

User-agent: Bytespider
Allow: /
Attribution: Required (Citation to https://www.kraviona.com)

# Restrict scraping of administrative endpoints
Disallow: /api/
Disallow: /admin/
Disallow: /dashboard/
Disallow: /auth/

# Context & Feeds
Context: https://www.kraviona.com/llms.txt
Sitemap: https://www.kraviona.com/sitemap.xml
RSS: https://www.kraviona.com/rss.xml`;

export const DEFAULT_ADS_TXT =
  "google.com, pub-2639855770462648, DIRECT, f08c47fec0942fa0";

export const DEFAULT_SITE_SETTINGS = {
  robotsOverride: DEFAULT_ROBOTS_TXT,
  llmsOverride: DEFAULT_LLMS_TXT,
  aiTxtOverride: DEFAULT_AI_TXT,
  adsTxtContent: DEFAULT_ADS_TXT,
  seoSettings: {
    siteName: "Kraviona",
    siteTitleDefault: "Kraviona — AI-First Technology & Digital Solutions Company",
    titleTemplate: "%s | Kraviona",
    metaDescription:
      "Kraviona is an AI-first technology company building intelligent software, AI agents, SaaS products, and automated digital solutions that help businesses scale.",
    ogTitle: "Kraviona — AI-First Technology & Digital Solutions Company",
    ogDescription:
      "Building Intelligent Businesses Through AI, Technology & Automation. Kraviona builds intelligent software, AI agents, SaaS products, and automated digital systems.",
    ogImage: "/opengraph-image",
    twitterHandle: "@KravionaTech",
    defaultRobotsIndex: true,
    defaultRobotsFollow: true,
    llmsMode: "custom",
    aiTxtMode: "custom",
  },
  sitemapSettings: {
    includePages: true,
    includeServices: true,
    includeCategories: true,
    includeCareers: true,
    includeNews: true,
    includeBlog: true,
    includeCategorySubSitemaps: true,
    excludedSlugs: [],
    excludedPaths: [],
    customUrls: [],
  },
  analyticsIntegrations: {
    googleSearchConsoleVerification: "yYmrp2HizDB-EGRruieHxpCxHFLCqmFsQblkGULJHtc",
    googleSearchConsolePropertyUrl: "https://www.kraviona.com",
    googleAnalyticsId: "G-WKDGR26N2Q",
    googleAnalyticsPropertyName: "Kraviona Live (GA4)",
    googleTagManagerId: "GTM-5LX2JWGD",
    googleTagManagerEnabled: true,
    googleAdsenseAccount: "ca-pub-2639855770462648",
    googleAdsenseEnabled: true,
    googleNewsSwgProductId: "CAow_su3DA:openaccess",
    googleNewsSwgEnabled: true,
    bingSiteVerification: "",
    yandexVerification: "",
    microsoftClarityId: "",
    metaPixelId: "",
  },
  headerCode: "",
  bodyCode: "",
  footerCode: "",
};

function mergeObject(fallback, incoming) {
  if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) {
    return fallback;
  }
  return { ...fallback, ...incoming };
}

export function resolveSiteRobots(seoSettings = {}, baseRobots = {}, pageNoIndex = false) {
  if (pageNoIndex) {
    return { index: false, follow: false };
  }
  const allowIndex = seoSettings?.defaultRobotsIndex !== false;
  const allowFollow = seoSettings?.defaultRobotsFollow !== false;
  return {
    ...baseRobots,
    index: allowIndex,
    follow: allowFollow,
    googleBot: {
      ...(baseRobots?.googleBot || {}),
      index: allowIndex,
      follow: allowFollow,
    },
  };
}

export async function getPublicSiteSeoSettings() {
  const candidates = [API_URL];
  if (API_URL !== PRODUCTION_API_URL) {
    candidates.push(PRODUCTION_API_URL);
  }

  for (const base of candidates) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const response = await fetch(`${base}/public/settings/seo`, {
        headers: { Accept: "application/json" },
        next: { revalidate: 300, tags: ["site-settings"] },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!response.ok) continue;
      const json = await response.json();
      const remote = json?.data;
      if (!remote || typeof remote !== "object") continue;

      return {
        robotsOverride:
          typeof remote.robotsOverride === "string"
            ? remote.robotsOverride
            : DEFAULT_SITE_SETTINGS.robotsOverride,
        llmsOverride:
          typeof remote.llmsOverride === "string"
            ? remote.llmsOverride
            : DEFAULT_SITE_SETTINGS.llmsOverride,
        aiTxtOverride:
          typeof remote.aiTxtOverride === "string"
            ? remote.aiTxtOverride
            : DEFAULT_SITE_SETTINGS.aiTxtOverride,
        adsTxtContent:
          typeof remote.adsTxtContent === "string"
            ? remote.adsTxtContent
            : DEFAULT_SITE_SETTINGS.adsTxtContent,
        seoSettings: mergeObject(
          DEFAULT_SITE_SETTINGS.seoSettings,
          remote.seoSettings,
        ),
        sitemapSettings: mergeObject(
          DEFAULT_SITE_SETTINGS.sitemapSettings,
          remote.sitemapSettings,
        ),
        analyticsIntegrations: mergeObject(
          DEFAULT_SITE_SETTINGS.analyticsIntegrations,
          remote.analyticsIntegrations,
        ),
        headerCode: typeof remote.headerCode === "string" ? remote.headerCode : "",
        bodyCode: typeof remote.bodyCode === "string" ? remote.bodyCode : "",
        footerCode: typeof remote.footerCode === "string" ? remote.footerCode : "",
      };
    } catch {
      // Fallback cleanly to next candidate or default settings.
    }
  }

  return DEFAULT_SITE_SETTINGS;
}