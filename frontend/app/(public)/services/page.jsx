import StudioArt from "@/components/Common/StudioArt";
import ServicesBanner from "@/components/Services/ServicesBanner";
import FeaturedServices from "@/components/Home/FeaturedServices";
import WhyChooseUs from "@/components/Services/WhyChooseUs";
import ContactFormDetails from "@/components/Contact/ContactFormDetails";
import { JsonLd } from "@/components/JsonLd";
import Link from "next/link";
import { SERVICE_LINKS, SERVICE_CATEGORY_HUBS } from "./serviceData.js";
import { defaultRobots } from "@/app/seoConfig.js";
import { breadcrumbSchema } from "@/lib/schema";
import { API_URL } from "@/utils/api";

export const revalidate = 3600;

async function getServicePages() {
  try {
    const response = await fetch(`${API_URL}/services`, {
      next: { revalidate: 3600, tags: ["services"] },
      headers: { Accept: "application/json" },
    });
    if (response.ok) {
      const json = await response.json();
      if (json?.data?.length) {
        const activeServices = json.data
          .filter((service) => service.isActive !== false)
          .map((service) => ({
            name: service.title || service.name,
            href: `/services/${service.slug}`,
            category: service.category,
          }));
        if (activeServices.length) return activeServices;
      }
    }
  } catch {}
  return SERVICE_LINKS;
}

// JSON-LD: Service Page Schema
const servicesPageSchema = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  "@id": "https://www.kraviona.com/services#webpage",
  url: "https://www.kraviona.com/services",
  name: "AI and Software Development Services | Kraviona",
  description:
    "Explore Kraviona's complete suite of AI & automation solutions, IT & technology services, SaaS products, e-commerce solutions, and digital marketing services.",
  isPartOf: { "@id": "https://www.kraviona.com/#website" },
};

const servicesBreadcrumbSchema = breadcrumbSchema([
  { name: "Home", url: "https://www.kraviona.com" },
  { name: "Services", url: "https://www.kraviona.com/services" },
]);

export const metadata = {
  title: { absolute: "AI and Software Development Services | Kraviona" },
  description:
    "Explore Kraviona's AI automation, MERN and Next.js software engineering, SaaS development, and technical SEO services for growing businesses.",
  authors: [{ name: "Kraviona", url: "https://www.kraviona.com" }],
  creator: "Kraviona",
  alternates: {
    canonical: "https://www.kraviona.com/services",
  },
  openGraph: {
    title: "AI and Software Development Services | Kraviona",
    description:
      "Explore Kraviona's AI automation, MERN and Next.js software engineering, SaaS development, and technical SEO services for growing businesses.",
    url: "https://www.kraviona.com/services",
    siteName: "Kraviona",
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: "/images/office/services-strategy.webp",
        width: 1774,
        height: 887,
        alt: "Kraviona – AI Solutions & Technology Services",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@KravionaTech",
    creator: "@KravionaTech",
    title: "AI and Software Development Services | Kraviona",
    description:
      "Explore Kraviona's AI automation, MERN and Next.js software engineering, SaaS development, and technical SEO services for growing businesses.",
    images: ["/images/office/services-strategy.webp"],
  },
  robots: defaultRobots,
};

const MainServices = async () => {
  const servicePages = await getServicePages();
  return (
    <>
      <JsonLd data={[servicesPageSchema, servicesBreadcrumbSchema]} />
      <ServicesBanner />

      {/* Service Category Hubs */}
      <section className="py-12 bg-surface border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-6">
            <p className="text-xs font-black uppercase tracking-widest text-accent mb-1">
              Core Technical Domains
            </p>
            <h2 className="text-2xl font-black text-dark">
              Choose a service by the problem you need to solve
            </h2>
            <p className="mt-3 max-w-3xl leading-relaxed">Start with the task that fails today. If visitors cannot find a page, review technical SEO. If they can reach it but cannot complete a purchase, trace the checkout. For manual work after the order, compare integration and workflow automation options.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
            {Object.values(SERVICE_CATEGORY_HUBS).map((hub) => (
              <Link
                key={hub.slug}
                href={`/services/${hub.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-primary/15 bg-white p-5 shadow-brand-sm transition duration-200 hover:border-primary/50 hover:shadow-brand-md motion-safe:hover:-translate-y-1"
              >
                <div>
                  <StudioArt name={hub.slug} className="mb-4" />
                  <h3 className="font-extrabold text-dark group-hover:text-accent transition-colors text-base mb-2">
                    {hub.categoryLabel}
                  </h3>
                  <p className="text-sm text-brand-muted line-clamp-4 leading-relaxed">
                    {hub.metaDescription}
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1 border-t border-primary/10 pt-4 text-sm font-bold text-primary group-hover:text-accent">
                  View Hub &rarr;
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Service Sub-Pages Navigation */}
      <section className="py-10 bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider mb-4">
            Explore Specific Services:
          </p>
          <div className="flex flex-wrap gap-3">
            {servicePages.map((s) => (
              <Link
                key={s.href}
                href={s.href}
                className="inline-flex min-h-11 items-center px-4 py-2 text-sm font-semibold text-primary-hover border border-primary-hover/30 rounded-full hover:bg-primary-hover hover:text-white transition-all duration-200"
              >
                {s.name}
              </Link>
            ))}
            <Link
              href="/instant-website-development-deployment"
              className="inline-flex min-h-11 items-center px-4 py-2 text-sm font-semibold text-primary-hover border border-primary-hover/30 rounded-full hover:bg-primary-hover hover:text-white transition-all duration-200"
            >
              Instant Website Development &amp; Deployment
            </Link>
            <Link
              href="/tools"
              className="inline-flex min-h-11 items-center px-4 py-2 text-sm font-semibold text-accent-dark border border-accent-dark/30 rounded-full hover:bg-accent-dark hover:text-white transition-all duration-200"
            >
              Free Engineering &amp; SEO Tools
            </Link>
          </div>
          <div className="mt-6 flex flex-wrap gap-4 text-xs font-semibold text-[#2D6E7A]">
            <Link href="/tools/seo-header-checker" className="underline hover:text-accent">SEO Meta &amp; Header Checker</Link>
            <Link href="/tools/ai-cost-calculator" className="underline hover:text-accent">AI Cost Calculator</Link>
            <Link href="/tools/cwv-checklist" className="underline hover:text-accent">Core Web Vitals Checklist</Link>
          </div>
        </div>
      </section>

      <FeaturedServices />
      <WhyChooseUs />
      <ContactFormDetails />
    </>
  );
};

export default MainServices;
