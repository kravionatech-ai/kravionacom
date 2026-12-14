/**
 * searchCatalog.js
 * Grounded static catalog of verified public Kraviona routes, service hubs,
 * core company pages, and consultation fallback metadata.
 * Ensures search results ONLY link to real, publicly accessible URLs.
 */

export const PUBLIC_SITE_URL = "https://www.kraviona.com";

export const CONTACT_CONSULTATION_CTA = {
  title: "Book a Free 30-Minute Consultation with Kraviona",
  description:
    "Tell our engineering and growth team what you are trying to build or improve. Get practical scope, architecture, and SEO/AI guidance directly from Founder Amar Kumar and Kraviona Tech Solutions.",
  url: "/contact",
  actionLabel: "Book Free Consultation",
  email: "contact@kraviona.com",
  phone: "+91 96085 53167",
};

export const VERIFIED_STATIC_PAGES = [
  {
    docId: "page:home",
    sourceType: "page",
    contentGroup: "pages",
    title: "Kraviona — AI-First Software Engineering, SaaS & SEO Company",
    description:
      "Kraviona Tech Solutions engineers custom web applications, Next.js & MERN systems, autonomous AI agents, SaaS platforms, e-commerce solutions, and technical SEO / GEO growth.",
    body:
      "Kraviona Tech Solutions in East Delhi serving Noida, Delhi NCR and remote clients globally. Founded by Amar Kumar. Services include Website Development, Custom Web Applications, AI Automation, Chatbots & RAG, Backend Architecture, Technical SEO, GEO, Digital Marketing, and Marketplace Seller Services.",
    category: "Company",
    url: "/",
    thumbnail: "/og-image.jpg",
    keywords: [
      "kraviona", "software company", "ai development", "web development", "technical seo",
      "saas engineering", "delhi ncr", "noida", "custom software",
    ],
    synonyms: ["home", "homepage", "kraviona tech solutions", "website agency", "software agency"],
    popularityScore: 95,
  },
  {
    docId: "page:services",
    sourceType: "page",
    contentGroup: "services",
    title: "All Kraviona Services — Web, AI, SaaS, E-Commerce & Digital Marketing",
    description:
      "Explore Kraviona's complete directory of software engineering, AI automation, SaaS backend architecture, marketplace seller management, and digital marketing services.",
    body:
      "IT & Technology Services, AI & Automation Solutions, SaaS & Software Products, E-commerce Solutions, and Digital Marketing Services with transparent scope and deliverables.",
    category: "Services Hub",
    url: "/services",
    thumbnail: "/og-image.jpg",
    keywords: ["services", "software services", "ai services", "web services", "seo services", "digital marketing"],
    synonyms: ["capabilities", "what kraviona does", "offerings", "all services"],
    popularityScore: 98,
  },
  {
    docId: "hub:web-development",
    sourceType: "service-hub",
    contentGroup: "services",
    title: "Custom Software & Web Development Services",
    description:
      "Enterprise web development, Next.js, React, MERN stack, custom web applications, and UI/UX systems built for speed and AI readiness.",
    body:
      "Build a website or custom web application for your business using Next.js App Router, React.js, Node.js, MongoDB, PostgreSQL, and Figma UI/UX design systems.",
    category: "IT & Technology Services",
    url: "/services/web-development",
    thumbnail: "/og-image.jpg",
    keywords: [
      "website development", "custom software", "web development", "business website",
      "mern stack", "nextjs", "react", "full stack", "web application",
    ],
    synonyms: ["need a website", "build website", "company website", "web engineering"],
    popularityScore: 92,
  },
  {
    docId: "hub:performance-ai",
    sourceType: "service-hub",
    contentGroup: "services",
    title: "Web Performance & AI Automation Solutions",
    description:
      "Autonomous AI agents, RAG chatbots, business workflow automation, Core Web Vitals speed optimization, and technical SEO readiness.",
    body:
      "AI automation for your company using custom AI agents, n8n, LangChain, LLM workflows, private knowledge-base chatbots, and sub-second Core Web Vitals optimization.",
    category: "AI & Automation Solutions",
    url: "/services/performance-ai",
    thumbnail: "/og-image.jpg",
    keywords: [
      "ai automation", "ai agents", "chatbot", "rag", "workflow automation",
      "web performance", "core web vitals", "speed optimization", "technical seo",
    ],
    synonyms: ["automate business", "ai integration", "llm workflows", "faster website"],
    popularityScore: 94,
  },
  {
    docId: "hub:backend-architecture",
    sourceType: "service-hub",
    contentGroup: "services",
    title: "SaaS Products & Backend Architecture Services",
    description:
      "Multi-tenant SaaS application development, resilient Node.js and Python backends, REST/GraphQL API development, and PostgreSQL/MongoDB database design.",
    body:
      "Launch B2B SaaS MVPs, scalable APIs, multi-tenant data isolation, automated billing, Redis caching, and high-concurrency cloud architecture.",
    category: "SaaS & Software Products",
    url: "/services/backend-architecture",
    thumbnail: "/og-image.jpg",
    keywords: [
      "saas development", "backend architecture", "api development", "database design",
      "multi-tenant", "nodejs", "microservices", "cloud architecture",
    ],
    synonyms: ["build saas", "mvp development", "server backend", "system design"],
    popularityScore: 88,
  },
  {
    docId: "hub:marketplace-seller",
    sourceType: "service-hub",
    contentGroup: "services",
    title: "E-Commerce & Marketplace Seller Growth Services",
    description:
      "Custom e-commerce storefronts plus complete Amazon and Flipkart seller account management, cataloging, marketplace PPC ads, and payout reconciliation.",
    body:
      "Grow your online store and marketplace sales with AI-powered storefronts, optimized product catalogs, marketplace advertising campaigns, and settlement accounting.",
    category: "E-commerce Solutions",
    url: "/services/marketplace-seller",
    thumbnail: "/og-image.jpg",
    keywords: [
      "ecommerce", "marketplace seller", "amazon seller", "flipkart seller",
      "cataloging", "ppc advertising", "online store", "account management",
    ],
    synonyms: ["sell online", "online shop", "marketplace growth"],
    popularityScore: 84,
  },
  {
    docId: "hub:branding-marketing",
    sourceType: "service-hub",
    contentGroup: "services",
    title: "Branding, Technical SEO & Digital Marketing Services",
    description:
      "Improve your online visibility with technical SEO, Generative Engine Optimization (GEO), brand identity, social media marketing, and lifecycle email campaigns.",
    body:
      "Rank your website on Google and AI answer engines, build credible brand positioning, increase organic search traffic, and convert visitors into qualified leads.",
    category: "Digital Marketing Services",
    url: "/services/branding-marketing",
    thumbnail: "/og-image.jpg",
    keywords: [
      "digital marketing", "branding", "technical seo", "geo", "aeo",
      "online visibility", "social media marketing", "email marketing", "brand identity",
    ],
    synonyms: [
      "rank on google", "famous online", "grow online", "search visibility",
      "promote business", "seo marketing",
    ],
    popularityScore: 91,
  },
  {
    docId: "page:solutions",
    sourceType: "solution",
    contentGroup: "pages",
    title: "Industry AI & Software Solutions",
    description:
      "Custom AI agents, software engineering, and process automation tailored for FinTech, E-Commerce, Healthcare, Real Estate, Logistics, and SaaS teams.",
    body:
      "Industry technology solutions combining AI process automation, custom web portals, data pipelines, and high-availability SaaS backends.",
    category: "Solutions",
    url: "/solutions",
    thumbnail: "/og-solutions.jpg",
    keywords: [
      "solutions", "industry solutions", "fintech", "healthcare", "ecommerce",
      "real estate", "logistics", "business process automation", "ai solutions",
    ],
    synonyms: ["enterprise solutions", "industry software", "company automation"],
    popularityScore: 89,
  },
  {
    docId: "page:pricing",
    sourceType: "page",
    contentGroup: "pages",
    title: "Transparent Service Pricing & Project Scopes",
    description:
      "Compare website development, SaaS MVP, AI automation, and technical SEO engagement models and request a custom estimate with a free 30-minute consultation.",
    body:
      "Clear project scopes, starter and growth packages, custom software engineering estimates, and free 30-minute discovery consultation.",
    category: "Pricing",
    url: "/pricing",
    thumbnail: "/og-image.jpg",
    keywords: ["pricing", "cost", "packages", "quote", "budget", "plans", "estimate"],
    synonyms: ["how much", "rates", "fees", "project cost"],
    popularityScore: 90,
  },
  {
    docId: "page:case-studies",
    sourceType: "case-study",
    contentGroup: "case-studies",
    title: "Software & AI Case Studies",
    description:
      "Review real Kraviona engineering case studies across AI knowledge assistants, multi-tenant SaaS platforms, headless e-commerce, and technical SEO architectures.",
    body:
      "Architecture breakdowns, challenges solved, technology stacks, and engineering outcomes across Kraviona client projects.",
    category: "Case Studies",
    url: "/case-studies",
    thumbnail: "/images/office/case-study-product.webp",
    keywords: ["case studies", "portfolio", "projects", "work", "rag assistant", "saas"],
    synonyms: ["examples", "client work", "past projects", "proof"],
    popularityScore: 86,
  },
  {
    docId: "page:gallery",
    sourceType: "resource",
    contentGroup: "resources",
    title: "Kraviona Studio & Project Gallery",
    description:
      "Visual showcase of Kraviona web applications, UI/UX interfaces, SaaS dashboards, and office engineering work.",
    body: "Product interfaces, visual design work, web engineering highlights, and team gallery.",
    category: "Gallery",
    url: "/gallery",
    thumbnail: "/og-image.jpg",
    keywords: ["gallery", "showcase", "ui showcase", "visual portfolio", "screenshots"],
    synonyms: ["designs", "ui examples", "pictures"],
    popularityScore: 70,
  },
  {
    docId: "page:about",
    sourceType: "page",
    contentGroup: "pages",
    title: "About Kraviona Tech Solutions",
    description:
      "Learn about Kraviona Tech Solutions in East Delhi, founded by Amar Kumar, building AI-ready software, web platforms, and search systems for Delhi NCR and remote clients.",
    body:
      "Kraviona Tech Solutions is based in East Delhi (110092) serving Noida, Delhi NCR, and remote businesses worldwide with software development, AI automation, and technical SEO.",
    category: "Company",
    url: "/about",
    thumbnail: "/og-image.jpg",
    keywords: ["about", "kraviona", "company", "east delhi", "noida", "delhi ncr", "amar kumar"],
    synonyms: ["who is kraviona", "our story", "mission", "location"],
    popularityScore: 82,
  },
  {
    docId: "page:team",
    sourceType: "page",
    contentGroup: "pages",
    title: "Meet the Kraviona Engineering & Growth Team",
    description:
      "Meet Kraviona founder Amar Kumar and the engineering, AI, design, and digital marketing specialists behind every delivery.",
    body: "Engineering leadership, full-stack developers, AI workflow architects, and SEO specialists.",
    category: "Company",
    url: "/team",
    thumbnail: "/amar.jpeg",
    keywords: ["team", "engineers", "developers", "founder", "leadership", "amar kumar"],
    synonyms: ["people", "who works at kraviona", "staff"],
    popularityScore: 75,
  },
  {
    docId: "page:author-amar",
    sourceType: "page",
    contentGroup: "resources",
    title: "Amar Kumar — Founder & Lead Engineer at Kraviona",
    description:
      "Profile, technical credentials, and published engineering & SEO guides authored by Kraviona founder Amar Kumar.",
    body:
      "Amar Kumar leads architecture, Next.js/MERN systems engineering, AI automation workflows, and Technical SEO / GEO strategy at Kraviona.",
    category: "Leadership",
    url: "/authors/amar-kumar",
    thumbnail: "/amar.jpeg",
    keywords: ["amar kumar", "founder", "author", "lead engineer", "architect"],
    synonyms: ["ceo", "owner", "articles by amar"],
    popularityScore: 76,
  },
  {
    docId: "page:careers",
    sourceType: "page",
    contentGroup: "pages",
    title: "Careers at Kraviona — Open Engineering & Growth Roles",
    description:
      "Explore current software engineering, AI, frontend, and digital marketing career opportunities at Kraviona Tech Solutions.",
    body: "Open roles, hiring process, remote and Delhi NCR opportunities at Kraviona.",
    category: "Careers",
    url: "/careers",
    thumbnail: "/og-image.jpg",
    keywords: ["careers", "jobs", "hiring", "openings", "internships", "work with us"],
    synonyms: ["apply", "vacancy", "employment"],
    popularityScore: 74,
  },
  {
    docId: "page:contact",
    sourceType: "page",
    contentGroup: "pages",
    title: "Contact Kraviona — Free 30-Minute Technical Consultation",
    description:
      "Get in touch with Kraviona Tech Solutions at contact@kraviona.com or +91 96085 53167 to book your free 30-minute consultation for web, AI, SaaS, or SEO projects.",
    body:
      "Contact Kraviona Tech Solutions, East Delhi 110092. Email contact@kraviona.com, phone/WhatsApp +91 96085 53167. Request a free 30-minute consultation.",
    category: "Contact",
    url: "/contact",
    thumbnail: "/og-image.jpg",
    keywords: [
      "contact", "consultation", "free consultation", "email", "phone", "whatsapp",
      "delhi", "noida", "get in touch", "support",
    ],
    synonyms: ["talk to expert", "book call", "hire kraviona", "discuss project"],
    popularityScore: 93,
  },
  {
    docId: "page:instant-website",
    sourceType: "service",
    contentGroup: "services",
    title: "Instant Website Development & Deployment",
    description:
      "Fast-turnaround website design, development, SEO baseline setup, and production cloud deployment for businesses ready to launch quickly.",
    body:
      "Rapid website development and deployment package with clean responsive design, fast Core Web Vitals, contact forms, and on-page SEO.",
    category: "IT & Technology Services",
    url: "/instant-website-development-deployment",
    thumbnail: "/og-image.jpg",
    keywords: [
      "instant website", "fast website launch", "quick website development",
      "business website", "website deployment",
    ],
    synonyms: ["launch website fast", "ready website", "need website urgently"],
    popularityScore: 85,
  },
  {
    docId: "page:blog",
    sourceType: "resource",
    contentGroup: "articles",
    title: "Kraviona Engineering & SEO Blog",
    description:
      "In-depth technical tutorials, architecture guides, Next.js & MERN patterns, AI automation workflows, and Technical SEO / GEO playbooks.",
    body: "Published engineering articles, SEO checklists, AI guides, and software tutorials.",
    category: "Resources",
    url: "/blog",
    thumbnail: "/og-image.jpg",
    keywords: ["blog", "articles", "guides", "tutorials", "engineering blog", "seo guides"],
    synonyms: ["posts", "read", "learn", "documentation"],
    popularityScore: 81,
  },
  {
    docId: "page:news",
    sourceType: "resource",
    contentGroup: "articles",
    title: "Tech & AI Industry News Updates",
    description:
      "Curated updates on AI engineering, search algorithms, web frameworks, and enterprise automation.",
    body: "Latest technology and AI industry news from Kraviona.",
    category: "News",
    url: "/news",
    thumbnail: "/og-image.jpg",
    keywords: ["news", "ai news", "tech news", "updates", "industry updates"],
    synonyms: ["latest news", "announcements"],
    popularityScore: 72,
  },
  {
    docId: "page:category",
    sourceType: "resource",
    contentGroup: "resources",
    title: "Browse Content Categories & Topic Hubs",
    description:
      "Explore organized article topics across MERN Stack, Technical SEO, Web Performance, AI & Automation, and Digital Growth.",
    body: "Topic hubs and resource categories covering full-stack development, SEO, and AI.",
    category: "Categories",
    url: "/category",
    thumbnail: "/og-image.jpg",
    keywords: ["categories", "topics", "topic hubs", "resources", "guides"],
    synonyms: ["browse topics", "tags"],
    popularityScore: 73,
  },
  {
    docId: "page:privacy-policy",
    sourceType: "page",
    contentGroup: "pages",
    title: "Privacy Policy | Kraviona Tech Solutions",
    description:
      "How Kraviona Tech Solutions collects, processes, and protects website visitor and client inquiry information.",
    body: "Privacy policy, data handling, cookies, analytics, and contact information.",
    category: "Legal",
    url: "/privacy-policy",
    thumbnail: "",
    keywords: ["privacy policy", "data protection", "cookies", "gdpr", "legal"],
    synonyms: ["privacy", "data policy"],
    popularityScore: 40,
  },
  {
    docId: "page:terms",
    sourceType: "page",
    contentGroup: "pages",
    title: "Terms of Service | Kraviona Tech Solutions",
    description:
      "Terms and conditions governing use of Kraviona website resources and technology service engagements.",
    body: "Terms of service, legal agreement, and acceptable use.",
    category: "Legal",
    url: "/terms",
    thumbnail: "",
    keywords: ["terms", "terms of service", "conditions", "legal"],
    synonyms: ["tos", "user agreement"],
    popularityScore: 38,
  },
];

// Known top-level CMS page slug -> verified public URL path mapping
const KNOWN_PAGE_URL_MAP = {
  home: "/",
  services: "/services",
  about: "/about",
  solutions: "/solutions",
  pricing: "/pricing",
  "case-studies": "/case-studies",
  gallery: "/gallery",
  team: "/team",
  careers: "/careers",
  contact: "/contact",
  blog: "/blog",
  news: "/news",
  category: "/category",
  "privacy-policy": "/privacy-policy",
  terms: "/terms",
  "instant-website-development-deployment": "/instant-website-development-deployment",
  "web-development": "/services/web-development",
  "backend-architecture": "/services/backend-architecture",
  "performance-ai": "/services/performance-ai",
  "branding-marketing": "/services/branding-marketing",
  "marketplace-seller": "/services/marketplace-seller",
};

export function resolveSafePathname(rawUrl = "") {
  const value = String(rawUrl || "").trim();
  if (!value) return "";
  if (value.startsWith("/")) {
    return value.split("#")[0].split("?")[0] || "/";
  }
  try {
    const parsed = new URL(value);
    if (parsed.hostname.includes("kraviona.com")) {
      return parsed.pathname.replace(/\/+$/, "") || "/";
    }
  } catch {
    return "";
  }
  return "";
}

export function resolveCmsPageUrl(page = {}) {
  const canonicalPath = resolveSafePathname(page?.seo?.canonicalUrl || page?.canonicalUrl);
  if (canonicalPath && !canonicalPath.startsWith("/admin")) {
    return canonicalPath;
  }
  const slug = String(page?.slug || "").trim().toLowerCase();
  if (!slug) return "";
  if (KNOWN_PAGE_URL_MAP[slug]) return KNOWN_PAGE_URL_MAP[slug];
  if (page?.pageType === "service-hub" || page?.pageType === "service") {
    return `/services/${slug}`;
  }
  return "";
}

export function isRouteAllowedPublic(url = "") {
  const clean = String(url || "").trim().toLowerCase();
  if (!clean || !clean.startsWith("/")) return false;
  if (
    clean.startsWith("/admin") ||
    clean.startsWith("/api") ||
    clean.startsWith("/dashboard") ||
    clean.startsWith("/login") ||
    clean.startsWith("/search") ||
    clean.startsWith("/_next")
  ) {
    return false;
  }
  return true;
}

export const CURATED_SUGGESTIONS = [
  "Website Development",
  "Technical SEO & GEO",
  "AI Automation & Agents",
  "AI Chatbot & RAG",
  "SaaS & Backend Architecture",
  "Web Performance Optimization",
  "Digital Marketing",
  "Pricing & Free Consultation",
  "Case Studies",
];
