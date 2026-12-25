import StudioArt from "@/components/Common/StudioArt";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { getDynamicPage } from "@/lib/pagesApi";
import { getPublicSiteSeoSettings, resolveSiteRobots } from "@/lib/siteSettings";
import { PUBLIC_CONTACT_EMAIL } from "@/lib/publicContact";
import {
  absoluteImageUrl,
  canonicalUrl,
  defaultRobots,
  SITE_NAME,
  SITE_TWITTER,
  SITE_URL,
} from "@/app/seoConfig";

const PAGE_SLUG = "instant-website-development-deployment";
const VERIFY_NOTE = /\[(?:V)ERIFY(?:\s*:[^\]]*)?\]/i;
const DEFAULT_HERO_DESCRIPTION =
  "Kraviona Tech Solutions provides Next.js, MERN stack, and custom website development and deployment services in Delhi. Project scope, delivery schedule, and deliverables are agreed in writing before work begins.";

function containsVerifyNote(value) {
  if (typeof value === "string") return VERIFY_NOTE.test(value);
  if (Array.isArray(value)) return value.some(containsVerifyNote);
  if (value && typeof value === "object") return Object.values(value).some(containsVerifyNote);
  return false;
}

/**
 * Strips only unverified leaf fields / unverified array items without wiping
 * entire parent containers (such as `hero`, `sections`, `faqs`, or `seo`).
 */
function removeUnverifiedContent(value) {
  if (typeof value === "string") {
    return VERIFY_NOTE.test(value) ? undefined : value;
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === "string") {
          return VERIFY_NOTE.test(item) ? undefined : item;
        }
        // Keep table rows aligned by dropping any row with an unverified cell
        if (Array.isArray(item)) {
          return containsVerifyNote(item) ? undefined : item;
        }
        if (item && typeof item === "object") {
          const isLeafItem =
            "question" in item ||
            "answer" in item ||
            ("name" in item && "acceptedAnswer" in item) ||
            (!("sections" in item) && !("items" in item) && !("rows" in item));
          if (isLeafItem && containsVerifyNote(item)) {
            return undefined;
          }
          return removeUnverifiedContent(item);
        }
        return item;
      })
      .filter((item) => item !== undefined);
  }
  if (value && typeof value === "object") {
    const out = {};
    for (const [key, item] of Object.entries(value)) {
      const cleaned = removeUnverifiedContent(item);
      if (cleaned !== undefined) {
        out[key] = cleaned;
      }
    }
    return out;
  }
  return value;
}

// Revalidate hourly and use on-demand revalidation on page updates.
export const revalidate = 3600;

function resolveCanonical(page) {
  return page?.canonical || page?.seo?.canonicalUrl || canonicalUrl(`/${PAGE_SLUG}`);
}

function resolveKeywords(page) {
  const primary = page?.keywords?.primary || page?.seo?.primaryKeyword || "";
  const secondary = Array.isArray(page?.keywords?.secondary) && page.keywords.secondary.length
    ? page.keywords.secondary
    : Array.isArray(page?.seo?.secondaryKeywords)
      ? page.seo.secondaryKeywords
      : [];
  return [primary, ...secondary].filter(Boolean);
}

function buildFallbackSchema(page) {
  const url = resolveCanonical(page);
  const faqs = Array.isArray(page?.faqs) && page.faqs.length ? page.faqs : (page?.seo?.faqSchema || []);
  const graph = [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#org`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: { "@type": "ImageObject", url: `${SITE_URL}/full-logo.webp`, width: 659, height: 226 },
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
    },
    {
      "@type": "LocalBusiness",
      "@id": `${SITE_URL}/#localbusiness`,
      name: SITE_NAME,
      url: SITE_URL,
      telephone: "+91-96085-53167",
      email: PUBLIC_CONTACT_EMAIL,
      parentOrganization: { "@id": `${SITE_URL}/#org` },
    },
    {
      "@type": "Service",
      "@id": `${url}#service`,
      name: page.title || page.h1,
      description: page.metaDescription || page.hero?.description || "",
      url,
      provider: { "@id": `${SITE_URL}/#org` },
    },
    {
      "@type": "WebPage",
      "@id": `${url}#webpage`,
      url,
      name: page.metaTitle || page.title,
      description: page.metaDescription || "",
      dateModified: page.updatedAt || undefined,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": `${url}#service` },
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${url}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Services", item: `${SITE_URL}/services` },
        { "@type": "ListItem", position: 3, name: page.title, item: url },
      ],
    },
  ];

  if (faqs.length) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${url}#faq`,
      mainEntity: faqs
        .filter((f) => f?.question && f?.answer)
        .map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: { "@type": "Answer", text: f.answer },
        })),
    });
  }

  return { "@context": "https://schema.org", "@graph": graph };
}

function parsePageSchema(page) {
  const raw = page?.schemaJson || page?.seo?.customSchema;
  if (raw && typeof raw === "string") {
    try {
      return removeUnverifiedContent(JSON.parse(raw));
    } catch {
      return buildFallbackSchema(page);
    }
  }
  if (raw && typeof raw === "object") return removeUnverifiedContent(raw);
  return buildFallbackSchema(page);
}

export async function generateMetadata() {
  const [rawPage, siteSettings] = await Promise.all([
    getDynamicPage(PAGE_SLUG, 0),
    getPublicSiteSeoSettings(),
  ]);
  if (!rawPage || rawPage.status !== "published") {
    return {
      title: "Page Not Found | Kraviona",
      robots: { index: false, follow: false },
    };
  }

  const page = removeUnverifiedContent(rawPage);
  const globalSeo = siteSettings?.seoSettings || {};
  const twitterHandle = globalSeo.twitterHandle || SITE_TWITTER;
  const siteBrandName = globalSeo.siteName || SITE_NAME;

  const title = page.metaTitle || page.seo?.metaTitle || page.title;
  const description = page.metaDescription || page.seo?.metaDescription || "";
  const canonical = resolveCanonical(page);
  const ogImage = absoluteImageUrl(page.ogImage || page.seo?.ogImage || "/og-web-development.jpg");
  const keywords = resolveKeywords(page);

  return {
    title: { absolute: title },
    description,
    keywords,
    authors: [{ name: "Amar Kumar", url: `${SITE_URL}/authors/amar-kumar` }],
    creator: siteBrandName,
    publisher: siteBrandName,
    alternates: { canonical },
    openGraph: {
      title: page.seo?.ogTitle || title,
      description: page.seo?.ogDescription || description,
      url: canonical,
      siteName: siteBrandName,
      type: "website",
      locale: "en_IN",
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: page.seo?.twitterCard || "summary_large_image",
      site: twitterHandle,
      creator: twitterHandle,
      title: page.seo?.twitterTitle || title,
      description: page.seo?.twitterDescription || description,
      images: [ogImage],
    },
    robots: resolveSiteRobots(globalSeo, defaultRobots, Boolean(page.seo?.noIndex)),
  };
}

export default async function InstantWebsiteDeploymentPage() {
  const page = await getDynamicPage(PAGE_SLUG, 0);

  if (!page || page.status !== "published") {
    notFound();
  }

  const safePage = removeUnverifiedContent(page);

  const schemaData = parsePageSchema(safePage);
  const h1 = safePage.h1 || safePage.seo?.h1 || safePage.hero?.title || safePage.title;
  const heroDescription = safePage.hero?.description || DEFAULT_HERO_DESCRIPTION;
  const primaryCtaLabel = safePage.hero?.ctaLabel || "Discuss Your Project";
  const primaryCtaHref = safePage.hero?.ctaHref || "/contact";
  const secondaryCtaLabel = safePage.hero?.secondaryCtaLabel || "View Pricing & Plans";
  const secondaryCtaHref = safePage.hero?.secondaryCtaHref || "/pricing";

  const sections = (Array.isArray(safePage.sections) ? safePage.sections : [])
    .filter((sec) => {
      if (!sec || sec.isVisible === false) return false;
      const cleanItems = Array.isArray(sec.items)
        ? sec.items.filter((it) => it && (it.title || it.description))
        : [];
      const hasRows = Array.isArray(sec.rows) && sec.rows.length > 0;
      const hasCopy = Boolean(sec.directAnswer || sec.content);
      return Boolean(sec.title && (cleanItems.length > 0 || hasRows || hasCopy));
    })
    .map((sec) => {
      const items = Array.isArray(sec.items)
        ? sec.items.filter((it) => it && (it.title || it.description))
        : [];
      if (sec.sectionId === "portfolio-proof" || sec.sectionType === "portfolio") {
        const titles = items.map((it) => String(it?.title || "").toLowerCase());
        const mentionsHidden =
          (/polytechub/i.test(sec.title || "") && !titles.some((t) => t.includes("polytechub"))) ||
          (/thewandernova/i.test(sec.title || "") && !titles.some((t) => t.includes("thewandernova")));
        if (mentionsHidden) {
          return {
            ...sec,
            title: "Portfolio Proof: Verified Production Deployments",
            items,
          };
        }
      }
      return { ...sec, items };
    })
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const rawFaqs = Array.isArray(safePage.faqs) && safePage.faqs.length ? safePage.faqs : (safePage.seo?.faqSchema || []);
  const faqs = rawFaqs.filter((faq) => faq?.question && faq?.answer);
  const formattedUpdated = safePage.updatedAt
    ? new Date(safePage.updatedAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : null;

  return (
    <div className="min-h-screen bg-[#F7F5F1] text-[#1A3840]">
      <JsonLd data={schemaData} />

      {/* Hero + Direct AEO Answer */}
      <header className="border-b border-[#E8E4DE] bg-white pt-28 pb-14 px-6 md:px-12">
        <div className="mx-auto max-w-6xl">
          <nav aria-label="Breadcrumb" className="mb-5 text-xs font-semibold text-[#5A7A82]">
            <ol className="flex flex-wrap items-center gap-2">
              <li><Link href="/" className="hover:text-[#0F5960]">Home</Link></li>
              <li aria-hidden="true">/</li>
              <li><Link href="/services" className="hover:text-[#0F5960]">Services</Link></li>
              <li aria-hidden="true">/</li>
              <li className="text-[#1A3840]">{safePage.title}</li>
            </ol>
          </nav>

            <div className="mx-auto max-w-7xl grid items-center gap-8 lg:grid-cols-[1.6fr_1fr]">
              <div>
                {safePage.hero?.eyebrow && (
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-[#B54629]">
                  {safePage.hero.eyebrow}
                </p>
              )}

              <h1 className="max-w-4xl text-3xl font-bold leading-tight tracking-tight text-[#1A3840] sm:text-5xl">
                {h1}
              </h1>

              {heroDescription && (
                <p className="mt-5 max-w-3xl border-l-2 border-[#0F5960] pl-4 text-base leading-relaxed text-[#48666E] md:text-lg">
                  {heroDescription}
                </p>
              )}

              <div className="mt-7 flex flex-wrap items-center gap-3">
                {primaryCtaLabel && primaryCtaHref && (
                  <Link
                    href={primaryCtaHref}
                    className="inline-flex items-center justify-center rounded-lg bg-[#B54629] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#9C3B21]"
                  >
                    {primaryCtaLabel}
                  </Link>
                )}
                {secondaryCtaLabel && secondaryCtaHref && (
                  <Link
                    href={secondaryCtaHref}
                    className="inline-flex items-center justify-center rounded-lg border border-[#0F5960] px-6 py-3.5 text-sm font-semibold text-[#0F5960] transition hover:bg-[#EAF3F5]"
                  >
                    {secondaryCtaLabel}
                  </Link>
                )}
              </div>
              </div>
              <StudioArt name="launch" priority />
            </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#E8E4DE] pt-4 text-xs text-[#5A7A82]">
            <span><strong>Provider:</strong> Kraviona Tech Solutions (East Delhi, Delhi 110092, India)</span>
            <span><strong>Lead Engineer:</strong> <Link href="/authors/amar-kumar" className="underline hover:text-[#0F5960]">Amar Kumar</Link></span>
            {formattedUpdated && (
              <span><strong>Last Updated:</strong> <time dateTime={safePage.updatedAt}>{formattedUpdated}</time></span>
            )}
          </div>
        </div>
      </header>

      {/* Dynamic API Sections */}
      <div className="mx-auto max-w-6xl space-y-14 px-6 py-14 md:px-12">
        {sections.map((section, idx) => (
          <section
            key={section.sectionId || idx}
            aria-labelledby={section.sectionId || `sec-${idx}`}
            className="rounded-2xl border border-[#E8E4DE] bg-white p-6 md:p-8"
          >
            {section.title && (
              <h2 id={section.sectionId || `sec-${idx}`} className="text-2xl font-bold text-[#1A3840] md:text-3xl">
                {section.title}
              </h2>
            )}
            {section.subtitle && (
              <p className="mt-1 text-sm font-semibold text-[#B54629]">{section.subtitle}</p>
            )}
            {section.directAnswer && (
              <p className="mt-4 max-w-4xl rounded-xl bg-[#EAF3F5]/60 p-4 text-sm leading-relaxed text-[#1A3840] md:text-base">
                {section.directAnswer}
              </p>
            )}
            {section.content && (
              <p className="mt-4 max-w-4xl text-sm leading-relaxed text-[#48666E] md:text-base">
                {section.content}
              </p>
            )}

            {/* Comparison Table */}
            {Array.isArray(section.headers) && section.headers.length > 0 && Array.isArray(section.rows) && section.rows.length > 0 && (
              <div className="mt-6 overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E8E4DE] bg-[#1A3840] text-white">
                      {section.headers.map((header, hIdx) => (
                        <th key={hIdx} className="px-4 py-3 font-semibold">{header}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8E4DE]">
                    {section.rows.map((row, rIdx) => (
                      <tr key={rIdx} className={rIdx % 2 === 1 ? "bg-[#F7F5F1]/60" : "bg-white"}>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className={`px-4 py-3 ${cIdx === 0 ? "font-semibold text-[#1A3840]" : "text-[#48666E]"}`}>
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Structured Items (Features, Process Steps, Pricing, Portfolio, Tech Stack) */}
            {Array.isArray(section.items) && section.items.length > 0 && (
              <div className={`mt-6 grid gap-4 ${section.sectionType === "process" ? "grid-cols-1" : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"}`}>
                {section.items.map((item, iIdx) => (
                  <div
                    key={iIdx}
                    className="flex flex-col justify-between rounded-xl border border-[#E8E4DE] bg-[#F7F5F1]/45 p-5"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {(item.timeline || item.badge) && (
                          <span className="rounded-full bg-[#EAF3F5] px-2.5 py-0.5 text-xs font-bold text-[#0F5960]">
                            {item.timeline || item.badge}
                          </span>
                        )}
                        {item.price && (
                          <span className="text-sm font-bold text-[#B54629]">{item.price}</span>
                        )}
                      </div>
                      <h3 className="mt-2.5 text-lg font-bold text-[#1A3840]">
                        {section.sectionType === "process" ? `${iIdx + 1}. ${item.title}` : item.title}
                      </h3>
                      {item.description && (
                        <p className="mt-2 text-sm leading-relaxed text-[#48666E]">{item.description}</p>
                      )}
                    </div>
                    {item.link && (
                      <div className="mt-4 pt-2">
                        <Link href={item.link} className="text-xs font-bold text-[#0F5960] underline hover:text-[#B54629]">
                          Explore Details →
                        </Link>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        ))}

        {/* Dynamic FAQs Section */}
        {faqs.length > 0 && (
          <section aria-labelledby="instant-website-faq" className="rounded-2xl border border-[#E8E4DE] bg-white p-6 md:p-8">
            <h2 id="instant-website-faq" className="text-2xl font-bold text-[#1A3840] md:text-3xl">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-sm text-[#5A7A82]">
              Direct answers on timelines, pricing in India, Next.js vs WordPress, and Vercel deployment.
            </p>
            <div className="mt-6 space-y-3">
              {faqs.map((faq, idx) => (
                <details key={idx} className="rounded-xl border border-[#E8E4DE] bg-[#F7F5F1]/45 p-4">
                  <summary className="cursor-pointer text-base font-bold text-[#1A3840]">
                    {faq.question}
                  </summary>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#48666E]">{faq.answer}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        {/* Consistent NAP & GEO Entity Footer Block */}
        <aside className="rounded-2xl border border-[#0F5960]/20 bg-[#1A3840] p-6 text-white md:p-8">
          <h2 className="text-xl font-bold">Kraviona Tech Solutions — Verified Entity & Contact</h2>
          <p className="mt-2 text-sm text-white/85">
            AI-first MERN stack, Next.js, and Technical SEO agency serving Delhi NCR, India, and global clients.
          </p>
          <div className="mt-4 grid gap-3 text-sm text-white/90 sm:grid-cols-3">
            <div><strong>Address:</strong> East Delhi, Delhi 110092, India</div>
            <div><strong>Email:</strong> {PUBLIC_CONTACT_EMAIL}</div>
            <div><strong>Phone:</strong> +91 96085 53167</div>
          </div>
        </aside>
      </div>
    </div>
  );
}
