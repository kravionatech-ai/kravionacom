import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock,
  Code2,
  FileCheck2,
  ShieldCheck,
} from "lucide-react";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema } from "@/lib/schema";
import { defaultRobots } from "@/app/seoConfig.js";

export const dynamic = "force-static";

export const metadata = {
  title: {
    absolute: "Web Development and SEO Pricing India | Kraviona",
  },
  description:
    "Compare transparent Kraviona pricing for AI-ready software, custom web applications, SaaS MVPs, autonomous AI automation, and technical SEO / GEO packages.",
  keywords: [
    "Kraviona Pricing",
    "AI Software Pricing",
    "Web Development Cost India",
    "MERN Stack Development Price",
    "AI SaaS MVP Cost",
    "AI Automation Pricing",
    "Technical SEO GEO Packages",
    "Next.js Development Cost",
  ],
  authors: [{ name: "Kraviona Tech", url: "https://www.kraviona.com" }],
  creator: "Kraviona Tech Solutions",
  alternates: { canonical: "https://www.kraviona.com/pricing" },
  openGraph: {
    title: "Web Development and SEO Pricing India | Kraviona",
    description:
      "Transparent pricing for AI-ready software, custom platforms, intelligent automation, and technical SEO services.",
    url: "https://www.kraviona.com/pricing",
    siteName: "Kraviona Tech Solutions",
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Kraviona Pricing Plans",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@KravionaTech",
    creator: "@KravionaTech",
    title: "Web Development and SEO Pricing India | Kraviona",
    description:
      "Transparent pricing for AI-ready software, custom platforms, intelligent automation, and technical SEO services.",
    images: ["/og-image.jpg"],
  },
  robots: defaultRobots,
};

const pricingTiers = [
  {
    slug: "starter",
    name: "Starter",
    tagline: "For early-stage startups & focused business launches",
    priceFrom: "₹25,000",
    priceSuffix: "onwards",
    timeline: "2–3 weeks",
    features: [
      "Conversion-focused web app or SaaS MVP",
      "Fast Next.js / React responsive frontend",
      "Node.js API routes & structured database setup",
      "Clean, documented modular repository",
      "Mobile-first UI/UX polish",
      "Technical SEO & schema.org foundation",
      "Core Web Vitals performance tuning",
      "14 days post-launch warranty & support",
    ],
    cta: "Choose Starter",
    ctaLink: "/contact?plan=starter",
    highlight: false,
  },
  {
    slug: "growth",
    name: "Growth",
    tagline: "For scaling businesses, MERN platforms & AI integration",
    priceFrom: "₹75,000",
    priceSuffix: "onwards",
    timeline: "4–8 weeks",
    features: [
      "Full MERN or Next.js + Node.js web platform",
      "Custom admin dashboard & operational analytics",
      "REST / GraphQL APIs with role-based auth",
      "Practical AI workflow or LLM assistant integration",
      "Redis caching & optimized database indexing",
      "Technical SEO, AEO & GEO implementation",
      "Sub-second LCP & Core Web Vitals optimization",
      "30 days priority post-launch engineering support",
    ],
    cta: "Start Growth Project",
    ctaLink: "/contact?plan=growth",
    highlight: true,
  },
  {
    slug: "enterprise",
    name: "Enterprise",
    tagline: "For multi-tenant SaaS products & custom AI systems",
    priceFrom: "Custom",
    priceSuffix: "milestone scope",
    timeline: "8–16 weeks",
    features: [
      "Multi-tenant SaaS & distributed cloud architecture",
      "Custom AI agents, RAG pipelines & n8n workflows",
      "Scalable API gateways, queues & rate limiting",
      "PostgreSQL / MongoDB partitioning & vector search",
      "Security hardening & access-control review",
      "End-to-end Technical SEO & search migration plan",
      "Dedicated lead engineer & weekly sprint demos",
      "60 days post-launch SLA & monitoring support",
    ],
    cta: "Talk to Lead Engineer",
    ctaLink: "/contact?plan=enterprise",
    highlight: false,
  },
];

const includedAlways = [
  {
    icon: Code2,
    title: "100% Code Ownership",
    text: "Full Git repository and IP transfer from day one.",
  },
  {
    icon: ShieldCheck,
    title: "NDA & Data Security",
    text: "Confidentiality guaranteed before discovery.",
  },
  {
    icon: Clock,
    title: "Weekly Sprint Demos",
    text: "Track working milestones every Friday.",
  },
  {
    icon: FileCheck2,
    title: "Written Fixed Quotes",
    text: "No surprise add-ons or hidden fees.",
  },
];

const seoPricing = [
  {
    service: "Technical SEO & AEO Audit",
    scope: "Crawl budget, canonicals, indexing, schema & Core Web Vitals action plan",
    price: "₹8,000 – ₹15,000",
    delivery: "5–7 days",
  },
  {
    service: "Monthly SEO & GEO Retainer",
    scope: "Ongoing technical fixes, content architecture, internal linking & reporting",
    price: "₹15,000 – ₹35,000 / mo",
    delivery: "Ongoing",
  },
  {
    service: "Core Web Vitals & Speed Remediation",
    scope: "Bundle trimming, SSR/ISR caching, LCP, INP & CLS engineering fixes",
    price: "₹10,000 – ₹20,000",
    delivery: "1–2 weeks",
  },
  {
    service: "Schema.org Knowledge Graph Setup",
    scope: "JSON-LD structured data for Organization, Services, Articles & FAQs",
    price: "₹6,000 – ₹10,000",
    delivery: "2–3 days",
  },
  {
    service: "Generative Engine Optimization (GEO)",
    scope: "Entity clarity, answer-engine formatting & citation readiness",
    price: "₹12,000 – ₹25,000",
    delivery: "1–2 weeks",
  },
  {
    service: "Custom AI Chatbot & RAG Setup",
    scope: "Trained on your docs & services with web/WhatsApp integration",
    price: "₹20,000 – ₹45,000",
    delivery: "1–3 weeks",
  },
];

const PRICING_URL = "https://www.kraviona.com/pricing";

const getDisplayedStartingPrice = (priceFrom) => {
  const numericPrice = String(priceFrom).replace(/[^\d]/g, "");
  return numericPrice || null;
};

const pricedTierOffers = pricingTiers.flatMap((tier) => {
  const price = getDisplayedStartingPrice(tier.priceFrom);

  if (!price) return [];

  return [
    {
      "@type": "Offer",
      name: `${tier.name} Plan`,
      url: PRICING_URL,
      price,
      priceCurrency: "INR",
      availability: "https://schema.org/InStock",
      description: `Starting at ${tier.priceFrom} ${tier.priceSuffix}.`,
      itemOffered: {
        "@type": "Service",
        name: `${tier.name} Plan`,
        description: `${tier.tagline}. Delivery timeline: ${tier.timeline}.`,
      },
    },
  ];
});

const pricingItemListSchema = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  "@id": `${PRICING_URL}#pricing-plans`,
  name: "Kraviona web development pricing plans",
  itemListElement: pricingTiers.map((tier, index) => {
    const price = getDisplayedStartingPrice(tier.priceFrom);

    return {
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Service",
        name: `${tier.name} Plan`,
        serviceType: `${tier.name} Plan`,
        description: `${tier.tagline}. Delivery timeline: ${tier.timeline}. ${tier.priceFrom} ${tier.priceSuffix}.`,
        url: PRICING_URL,
        provider: { "@id": "https://www.kraviona.com/#org" },
        ...(price && {
          offers: {
            "@type": "Offer",
            price,
            priceCurrency: "INR",
            availability: "https://schema.org/InStock",
          },
        }),
      },
    };
  }),
};

const pricingOfferSchema = {
  "@context": "https://schema.org",
  "@type": "AggregateOffer",
  name: "Kraviona starting-price web development plans",
  url: PRICING_URL,
  priceCurrency: "INR",
  lowPrice: String(
    Math.min(...pricedTierOffers.map((offer) => Number(offer.price))),
  ),
  highPrice: String(
    Math.max(...pricedTierOffers.map((offer) => Number(offer.price))),
  ),
  offerCount: pricedTierOffers.length,
  availability: "https://schema.org/InStock",
  description:
    "Published starting prices for Starter and Growth plans. Enterprise pricing is custom.",
  seller: { "@id": "https://www.kraviona.com/#org" },
  offers: pricedTierOffers,
};

const Pricing = () => {
  return (
    <div className="min-h-screen bg-surface font-sans">
      <JsonLd
        data={[
          pricingOfferSchema,
          pricingItemListSchema,
          breadcrumbSchema([
            { name: "Home", url: "https://www.kraviona.com" },
            { name: "Pricing", url: "https://www.kraviona.com/pricing" },
          ]),
        ]}
      />

      <section className="border-b border-primary/10 bg-hero-gradient px-6 pt-28 pb-12 md:pt-32 md:pb-14 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <nav
            aria-label="Breadcrumb"
            className="mb-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-muted"
          >
            <Link href="/" className="hover:text-primary transition-colors">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-accent-dark" aria-hidden="true" />
            <span className="text-primary" aria-current="page">
              Pricing
            </span>
          </nav>

          <span className="mx-auto block w-fit rounded-full border border-accent-dark/20 bg-accent-tint px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-accent-dark">
            Transparent Project Pricing
          </span>

          <h1 className="mt-5 text-4xl font-black tracking-tight text-dark sm:text-5xl lg:text-6xl leading-[1.1]">
            Web Development and SEO Pricing
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-brand-muted sm:text-lg">
            Clear starting investment tiers for custom web platforms, MERN apps, AI workflow automation, and technical SEO. Exact scope and fixed milestones are finalized on our discovery call.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1340px] px-6 py-12 lg:px-10">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {pricingTiers.map((tier) => (
            <article
              key={tier.name}
              className={`relative flex h-full flex-col rounded-3xl border p-8 shadow-card transition-all duration-300 hover:-translate-y-1 ${
                tier.highlight
                  ? "border-primary bg-primary text-white ring-4 ring-primary/10 shadow-brand-md"
                  : "border-primary/15 bg-white"
              }`}
            >
              {tier.highlight && (
                <span className="absolute right-6 top-6 rounded-full bg-accent-dark px-3.5 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-white">
                  Most Popular
                </span>
              )}

              <div>
                <h2
                  className={`text-2xl font-black ${
                    tier.highlight ? "text-white" : "text-primary"
                  }`}
                >
                  {tier.name}
                </h2>
                <p
                  className={`mt-2 min-h-[2.75rem] text-sm leading-relaxed ${
                    tier.highlight ? "text-white/80" : "text-brand-muted"
                  }`}
                >
                  {tier.tagline}
                </p>

                <div className="mt-6 flex items-baseline gap-2">
                  <span
                    className={`text-4xl font-black tracking-tight ${
                      tier.highlight ? "text-white" : "text-accent-dark"
                    }`}
                  >
                    {tier.priceFrom}
                  </span>
                  <span
                    className={`text-sm font-semibold ${
                      tier.highlight ? "text-white/75" : "text-brand-muted"
                    }`}
                  >
                    {tier.priceSuffix}
                  </span>
                </div>

                <p
                  className={`mt-2.5 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${
                    tier.highlight
                      ? "bg-white/10 text-white"
                      : "bg-primary-tint text-primary"
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  Typical delivery: {tier.timeline}
                </p>
              </div>

              <ul className="mt-8 flex-1 space-y-3.5 border-t border-current/10 pt-6">
                {tier.features.map((feature) => (
                  <li
                    key={feature}
                    className={`flex items-start gap-3 text-sm leading-relaxed ${
                      tier.highlight ? "text-white/90" : "text-brand-muted"
                    }`}
                  >
                    <CheckCircle2
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        tier.highlight ? "text-[#F28C5E]" : "text-accent-dark"
                      }`}
                    />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <Link
                href={tier.ctaLink}
                className={`mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-2 ${
                  tier.highlight
                    ? "bg-accent-dark text-white hover:brightness-95 focus-visible:ring-white"
                    : "border border-primary/25 bg-surface text-primary hover:bg-primary hover:text-white focus-visible:ring-primary"
                }`}
              >
                {tier.cta}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </article>
          ))}
        </div>

        <section className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {includedAlways.map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="flex items-start gap-3.5 rounded-2xl border border-primary/15 bg-white p-5 shadow-xs"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-tint text-primary">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-primary">{title}</h3>
                <p className="mt-0.5 text-xs leading-relaxed text-brand-muted">
                  {text}
                </p>
              </div>
            </div>
          ))}
        </section>

        <section className="mt-14 rounded-3xl border border-primary/15 bg-white p-6 shadow-card sm:p-8 lg:p-10">
          <div className="mb-8 flex flex-col justify-between gap-4 border-b border-primary/10 pb-6 md:flex-row md:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.22em] text-accent-dark">
                Standalone Sprints &amp; Retainers
              </span>
              <h2 className="mt-2 text-2xl font-black text-primary sm:text-3xl">
                Specialized AI, Technical SEO &amp; Speed Packages
              </h2>
              <p className="mt-1.5 text-sm text-brand-muted">
                Book an isolated audit, speed optimization sprint, or AI chatbot setup without committing to a full rebuild.
              </p>
            </div>
            <Link
              href="/contact?topic=Custom+Add-On+Quote"
              className="inline-flex w-fit items-center gap-2 rounded-xl bg-primary-tint px-4 py-2.5 text-xs font-bold text-primary transition hover:bg-primary hover:text-white"
            >
              Request Custom Quote
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-primary/10">
            {seoPricing.map((item) => (
              <div
                key={item.service}
                className="grid grid-cols-1 gap-2 py-4 sm:grid-cols-12 sm:items-center sm:gap-4"
              >
                <div className="sm:col-span-6">
                  <h3 className="text-base font-bold text-primary">
                    {item.service}
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-brand-muted">
                    {item.scope}
                  </p>
                </div>
                <div className="sm:col-span-3">
                  <span className="text-sm font-extrabold text-accent-dark">
                    {item.price}
                  </span>
                </div>
                <div className="sm:col-span-3 sm:text-right">
                  <span className="inline-flex items-center rounded-full bg-surface px-3 py-1 text-xs font-semibold text-primary">
                    {item.delivery}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="mx-auto mt-10 max-w-3xl text-center">
          <p className="text-xs leading-relaxed text-brand-muted sm:text-sm">
            All listed prices are exclusive of applicable GST. Fixed-scope builds typically follow a 50% kickoff / 50% delivery schedule (or milestone-based tranches for Enterprise projects).{" "}
            <Link href="/contact" className="font-bold text-primary underline hover:text-accent-dark">
              Book a free 30-minute discovery call
            </Link>{" "}
            for an itemized proposal.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Pricing;
