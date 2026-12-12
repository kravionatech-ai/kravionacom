import { PUBLIC_CONTACT_EMAIL } from "../constants/publicContact.js";

const CANONICAL_URL = "https://www.kraviona.com/instant-website-development-deployment";

const faqs = [
  {
    question: "How fast can a website be built and deployed?",
    answer: "Project timelines depend on the agreed scope, available content, and integrations. Contact us to discuss a schedule for your requirements.",
  },
  {
    question: "How much does a business website cost in India?",
    answer: "Pricing depends on the agreed project scope. Contact us to discuss your requirements and request a proposal.",
  },
  {
    question: "Next.js vs WordPress for a business website — which is better?",
    answer:
      "Next.js on Vercel delivers faster server-rendered HTML, zero plugin vulnerabilities, and full control over Core Web Vitals and JSON-LD schema. WordPress works for basic blogs, whereas Next.js scales better for SaaS, SEO, and custom business logic.",
  },
  {
    question: "What is included in your website development and deployment service?",
    answer: "Deliverables vary by project. The agreed proposal will list the components and services included in your scope.",
  },
  {
    question: "Why deploy on Vercel instead of shared hosting?",
    answer:
      "Vercel provides automated Git CI/CD previews, global edge CDN caching, native Next.js image optimization, TLS 1.3 SSL, and on-demand ISR revalidation without manual server maintenance.",
  },
  {
    question: "Can I edit pages, blogs, and SEO tags after launch?",
    answer:
      "Yes. Kraviona connects your site to our MongoDB-backed Admin CMS so you can update titles, meta descriptions, headings, FAQs, and page sections and sync changes live instantly.",
  },
  {
    question: "Do you build in Delhi NCR or serve clients across India and globally?",
    answer:
      "Kraviona Tech Solutions operates from East Delhi (Delhi 110092, India) and serves businesses across Delhi NCR, Noida, Gurugram, Bengaluru, Mumbai, and international markets.",
  },
  {
    question: "Do I get full ownership of the source code and domain?",
    answer: "Ownership and handover terms are confirmed in writing as part of each project agreement.",
  },
  {
    question: "How do you optimize new websites for AI search engines (GEO & AEO)?",
    answer:
      "We structure every page with direct 40-60 word answer blocks, clean HTML tables, verified FAQPage and Service JSON-LD graphs, /llms.txt indexing, and open AI search crawler access.",
  },
];

const buildInstantWebsiteSchema = (updatedIso = "2026-12-10T00:00:00.000Z") => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://www.kraviona.com/#org",
      name: "Kraviona Tech Solutions",
      url: "https://www.kraviona.com",
      logo: {
        "@type": "ImageObject",
        url: "https://www.kraviona.com/full-logo.webp",
        width: 659,
        height: 226,
      },
      email: PUBLIC_CONTACT_EMAIL,
      telephone: "+91 96085 53167",
      address: {
        "@type": "PostalAddress",
        streetAddress: "East Delhi",
        addressLocality: "Delhi",
        addressRegion: "Delhi",
        postalCode: "110092",
        addressCountry: "IN",
      },
      founder: {
        "@type": "Person",
        "@id": "https://www.kraviona.com/authors/amar-kumar#person",
        name: "Amar Kumar",
        url: "https://www.kraviona.com/authors/amar-kumar",
      },
      sameAs: [
        "https://www.linkedin.com/company/kravionai",
        "https://www.facebook.com/profile.php?id=61570716181916",
        "https://x.com/KravionaTech",
      ],
    },
    {
      "@type": "LocalBusiness",
      "@id": "https://www.kraviona.com/#localbusiness",
      name: "Kraviona Tech Solutions",
      url: "https://www.kraviona.com",
      image: "https://www.kraviona.com/og-web-development.jpg",
      telephone: "+91-96085-53167",
      email: PUBLIC_CONTACT_EMAIL,
      priceRange: "₹₹",
      parentOrganization: { "@id": "https://www.kraviona.com/#org" },
      address: {
        "@type": "PostalAddress",
        streetAddress: "East Delhi",
        addressLocality: "Delhi",
        addressRegion: "Delhi",
        postalCode: "110092",
        addressCountry: "IN",
      },
      areaServed: ["Delhi", "Delhi NCR", "Noida", "Gurugram", "India"],
    },
    {
      "@type": "Service",
      "@id": `${CANONICAL_URL}#service`,
      name: "Instant Website Development & Deployment",
      serviceType: "Website Development and Deployment Service",
      description:
        "Done-for-you Next.js and MERN stack website development and Vercel deployment service in Delhi with technical SEO, Schema.org JSON-LD, and AEO/GEO optimization.",
      url: CANONICAL_URL,
      provider: { "@id": "https://www.kraviona.com/#org" },
      areaServed: [
        { "@type": "City", name: "Delhi" },
        { "@type": "AdministrativeArea", name: "Delhi NCR" },
        { "@type": "Country", name: "India" },
      ],
      offers: {
        "@type": "Offer",
        priceCurrency: "INR",
        availability: "https://schema.org/InStock",
        priceSpecification: {
          "@type": "PriceSpecification",
          priceCurrency: "INR",
          description: "Pricing is discussed after the project scope is agreed.",
        },
      },
    },
    {
      "@type": "WebPage",
      "@id": `${CANONICAL_URL}#webpage`,
      url: CANONICAL_URL,
      name: "Instant Website Development & Deployment | Kraviona",
      description: "Discuss website development and deployment requirements with Kraviona Tech Solutions in Delhi.",
      inLanguage: "en-IN",
      datePublished: "2026-12-10T00:00:00.000Z",
      dateModified: updatedIso,
      isPartOf: { "@id": "https://www.kraviona.com/#website" },
      about: { "@id": `${CANONICAL_URL}#service` },
      author: { "@id": "https://www.kraviona.com/authors/amar-kumar#person" },
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${CANONICAL_URL}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://www.kraviona.com" },
        { "@type": "ListItem", position: 2, name: "Services", item: "https://www.kraviona.com/services" },
        { "@type": "ListItem", position: 3, name: "Instant Website Development & Deployment", item: CANONICAL_URL },
      ],
    },
    {
      "@type": "FAQPage",
      "@id": `${CANONICAL_URL}#faq`,
      mainEntity: faqs.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    },
  ],
});

export const instantWebsitePageSeed = {
  slug: "instant-website-development-deployment",
  title: "Instant Website Development & Deployment",
  pageType: "service",
  status: "published",
  metaTitle: "Instant Website Development & Deployment | Kraviona",
  metaDescription:
    "Discuss website development and deployment requirements with Kraviona Tech Solutions in Delhi.",
  h1: "Instant Website Development & Deployment Service in Delhi",
  canonical: CANONICAL_URL,
  ogImage: "/og-web-development.jpg",
  keywords: {
    primary: "instant website development",
    secondary: [
      "website development and deployment service",
      "fast website development company",
      "website development company in Delhi",
      "Next.js website development India",
      "MERN stack development agency",
      "done-for-you website",
      "website deployment on Vercel",
    ],
  },
  hero: {
    badge: "Website Development & Deployment",
    eyebrow: "Website Development & Deployment Service • Delhi, India",
    title: "Instant Website Development & Deployment Service in Delhi",
    highlight: "Delivery Based on Agreed Scope",
    description: "Kraviona Tech Solutions provides website development and deployment services in Delhi. Project scope, delivery schedule, and deliverables are agreed before work begins.",
    ctaLabel: "Discuss Your Project",
    ctaHref: "/contact",
    secondaryCtaLabel: "View Pricing & Plans",
    secondaryCtaHref: "/pricing",
    bannerImage: "/og-web-development.jpg",
  },
  sections: [
    {
      sectionId: "what-you-get",
      sectionType: "features",
      title: "What You Get with Our Done-For-You Website Development",
      subtitle: "Done-for-you website engineered for search, speed, and AI citations",
      directAnswer:
        "Project scope, deliverables, and handover terms are agreed in writing before work begins.",
      content:
        "Every build is structured around clean semantic HTML, canonical URL governance, and modular API connectivity so your marketing team can edit copy without developer bottlenecks.",
      items: [
        {
          title: "Next.js App Router Frontend",
          description: "Server-rendered pages, clean semantic headings, responsive Tailwind UI, and zero template bloat.",
          badge: "Core",
          link: "/services/nextjs-development",
        },
        {
          title: "Vercel Edge Deployment & SSL",
          description: "Automated Git CI/CD, TLS 1.3 SSL, custom domain routing, and on-demand cache revalidation.",
          badge: "Deploy",
          link: "/services/web-performance-optimization",
        },
        {
          title: "Technical SEO, AEO & GEO Ready",
          description: "Unique title/meta tags, self-referencing canonicals, XML sitemap sync, /llms.txt, and JSON-LD schema.",
          badge: "Search",
          link: "/services/technical-seo",
        },
        {
          title: "MERN Backend & Admin CMS",
          description: "MongoDB + Node.js REST APIs synced with the Kraviona admin panel for instant draft/publish control.",
          badge: "Backend",
          link: "/services/mern-stack-development",
        },
        {
          title: "Lead Forms & Analytics Tracking",
          description: "Protected contact/lead capture with Google Analytics 4 (GA4) and Google Search Console verification.",
          badge: "Growth",
          link: "/contact",
        },
        {
          title: "Full Code & Domain Ownership",
          description: "Ownership and handover terms are confirmed in the project agreement.",
          badge: "Handover",
        },
      ],
      order: 1,
      isVisible: false,
    },
    {
      sectionId: "launch-process",
      sectionType: "process",
      title: "Project Delivery Process",
      subtitle: "Stages and schedule depend on the agreed project scope",
      directAnswer: "Project stages and schedule are confirmed during scoping and recorded in the project agreement.",
      items: [],
      order: 2,
      isVisible: false,
    },
    {
      sectionId: "tech-stack",
      sectionType: "techStack",
      title: "Next.js, MERN Stack & Vercel Deployment Architecture",
      subtitle: "Production stack engineered for speed, crawlability, and scale",
      directAnswer:
        "Kraviona engineers fast websites in India using Next.js App Router, React, Node.js, Express, MongoDB, and Tailwind CSS hosted on Vercel. Server-side rendering and Incremental Static Regeneration deliver crawlable HTML, clean URL structures, edge caching, and seamless integration with custom APIs, payment gateways, and AI assistants.",
      items: [
        { title: "Next.js App Router", badge: "SSR / ISR", description: "Server Components & generateMetadata for instant crawlable HTML.", link: "/services/nextjs-development" },
        { title: "React & Tailwind CSS", badge: "Frontend", description: "Lean UI components with minimal client-side JavaScript overhead.", link: "/services/react-development" },
        { title: "Node.js & Express API", badge: "Backend", description: "RESTful endpoints at api.kraviona.com with JWT admin security.", link: "/services/nodejs-development" },
        { title: "MongoDB & Mongoose", badge: "Database", description: "Flexible document schemas for pages, blogs, leads, and SEO tags.", link: "/services/database-architecture" },
        { title: "Vercel Edge Network", badge: "Deployment", description: "Global CDN caching, automated SSL, and on-demand revalidation.", link: "/services/web-app-development" },
        { title: "Schema.org + llms.txt", badge: "AEO / GEO", description: "Machine-readable entity graphs for Google and AI answer engines.", link: "/services/technical-seo" },
      ],
      order: 3,
      isVisible: true,
    },
    {
      sectionId: "pricing-packages",
      sectionType: "pricing",
      title: "How Much Does a Business Website Cost in India?",
      subtitle: "Transparent packages with clear scope boundaries",
      directAnswer: "Pricing and delivery schedules are agreed after reviewing project requirements.",
      items: [
        {
          title: "Starter Launchpad",
          price: "",
          timeline: "",
          badge: "For Startups & Local Brands",
          description: "Scope and deliverables are agreed in the project proposal.",
          link: "/contact",
        },
        {
          title: "Growth Business Website",
          price: "",
          timeline: "",
          badge: "",
          description: "Scope and deliverables are agreed in the project proposal.",
          link: "/contact",
        },
        {
          title: "Custom SaaS / AI Launch",
          price: "",
          timeline: "",
          badge: "Enterprise & SaaS",
          description: "Scope and deliverables are agreed in the project proposal.",
          link: "/services/saas-development",
        },
      ],
      order: 4,
      isVisible: false,
    },
    {
      sectionId: "portfolio-proof",
      sectionType: "portfolio",
      title: "Selected Project Work",
      subtitle: "Project references will be added after confirmation",
      directAnswer: "Contact us for information about relevant project experience.",
      items: [
        {
          title: "",
          badge: "",
          description: "",
          link: "/case-studies",
        },
        {
          title: "",
          badge: "",
          description: "",
          link: "/gallery",
        },
        {
          title: "Alokworld.in",
          badge: "Next.js + MERN Stack",
          description:
            "Community directory and matrimonial platform built with Next.js, React.js, Node.js, MongoDB, and Tailwind CSS.",
          link: "/case-studies",
        },
      ],
      order: 5,
      isVisible: false,
    },
    {
      sectionId: "platform-comparison",
      sectionType: "comparison",
      title: "Next.js vs WordPress vs Template Builders for Business Websites",
      subtitle: "Objective technical comparison across speed, SEO, and control",
      directAnswer:
        "For speed, security, and search visibility, custom Next.js website development on Vercel outperforms WordPress plugins and drag-and-drop template builders. WordPress requires ongoing plugin patching and caching tweaks, while template builders restrict code-level technical SEO and Schema control. Next.js ships lean HTML with full developer and CMS flexibility.",
      headers: ["Evaluation Factor", "Kraviona (Next.js + Vercel)", "WordPress", "Template Builders (Wix / Squarespace)"],
      rows: [
        ["Typical Launch Time", "Scope dependent", "1–3 weeks with theme/plugins", "2–7 days (DIY setup)"],
        ["Core Web Vitals Control", "Full code-level LCP/CLS/JS control", "Depends on theme & cache plugins", "Limited platform script control"],
        ["Technical SEO & JSON-LD", "Custom Schema.org @graph & /llms.txt", "Via Yoast/RankMath plugins", "Basic built-in meta fields"],
        ["Security & Maintenance", "No PHP/plugin vulnerabilities; Edge TLS", "Frequent plugin & core updates needed", "Managed by vendor"],
        ["Custom API / AI Readiness", "Native Node.js, MongoDB & LLM APIs", "Limited without custom PHP/headless", "Restricted embeds & webhooks"],
        ["Code Ownership", "100% custom Git repository", "Theme/plugin licensed", "Platform-locked"],
      ],
      order: 6,
      isVisible: true,
    },
    {
      sectionId: "bottom-cta",
      sectionType: "cta",
      title: "Discuss Your Website Project",
      subtitle: "Founder-led engineering from East Delhi, India",
      directAnswer:
        "Kraviona Tech Solutions is an AI-first technology and MERN stack development agency based in East Delhi, Delhi 110092, India. Contact Amar Kumar and the engineering team at contact@kraviona.com or +91 96085 53167 to scope your instant website development and deployment sprint.",
      items: [
        {
          title: "Book a 30-Minute Discovery Call",
          description: "Discuss scope, target launch date, and exact pricing with Lead Engineer Amar Kumar.",
          link: "/contact",
          badge: "Primary CTA",
        },
      ],
      order: 7,
      isVisible: true,
    },
  ],
  faqs,
  schemaJson: JSON.stringify(buildInstantWebsiteSchema(), null, 2),
  seo: {
    metaTitle: "Instant Website Development & Deployment | Kraviona",
    metaDescription:
      "Discuss website development and deployment requirements with Kraviona Tech Solutions in Delhi.",
    primaryKeyword: "instant website development",
    secondaryKeywords: [
      "website development and deployment service",
      "fast website development company",
      "website development company in Delhi",
      "Next.js website development India",
      "MERN stack development agency",
      "done-for-you website",
      "website deployment on Vercel",
    ],
    searchIntent: "Commercial / Transactional",
    h1: "Instant Website Development & Deployment Service in Delhi",
    canonicalUrl: CANONICAL_URL,
    robotsMeta: "index, follow",
    noIndex: false,
    ogTitle: "Instant Website Development & Deployment | Kraviona",
    ogDescription:
      "Discuss website development and deployment requirements with Kraviona Tech Solutions in Delhi.",
    ogImage: "/og-web-development.jpg",
    twitterCard: "summary_large_image",
    schemaType: "Service",
    customSchema: JSON.stringify(buildInstantWebsiteSchema(), null, 2),
    faqSchema: faqs,
    breadcrumbSchema: [
      { name: "Home", url: "https://www.kraviona.com" },
      { name: "Services", url: "https://www.kraviona.com/services" },
      { name: "Instant Website Development & Deployment", url: CANONICAL_URL },
    ],
    internalLinks: [
      { label: "Next.js Development", url: "/services/nextjs-development", anchorText: "Next.js website development" },
      { label: "MERN Stack Development", url: "/services/mern-stack-development", anchorText: "MERN stack development agency" },
      { label: "Technical SEO Services", url: "/services/technical-seo", anchorText: "technical SEO and AEO/GEO" },
      { label: "Pricing", url: "/pricing", anchorText: "website pricing packages" },
      { label: "Contact", url: "/contact", anchorText: "book a consultation" },
    ],
  },
};
