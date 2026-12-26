import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema, webPageSchema } from "@/lib/schema";
import { buildMetadata } from "@/app/seoConfig";
import SeoHeaderCheckerClient from "@/components/Tools/SeoHeaderCheckerClient";

export const dynamic = "force-static";

const TITLE = "SEO Meta, Canonical & Header Checker | Kraviona";
const DESC =
  "Validate HTML head metadata and HTTP headers client-side: inspect title/description length, canonical URLs, X-Robots-Tag directives, OG images, and JSON-LD syntax.";

export const metadata = buildMetadata({
  title: { absolute: TITLE },
  description: DESC,
  path: "/tools/seo-header-checker",
  image: "/images/studio/search.webp",
  imageAlt: "SEO Meta, Canonical and HTTP Header Checker tool",
});

export default function SeoHeaderCheckerPage() {
  return (
    <div className="min-h-screen bg-surface pt-28 pb-20 text-dark">
      <JsonLd
        data={[
          webPageSchema({
            type: "WebApplication",
            url: "https://www.kraviona.com/tools/seo-header-checker",
            name: TITLE,
            description: DESC,
            image: "https://www.kraviona.com/images/studio/search.webp",
          }),
          breadcrumbSchema([
            { name: "Home", url: "https://www.kraviona.com" },
            { name: "Tools", url: "https://www.kraviona.com/tools" },
            { name: "SEO Header Checker", url: "https://www.kraviona.com/tools/seo-header-checker" },
          ]),
        ]}
      />

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-10">
        <header className="max-w-3xl">
          <nav className="mb-4 text-xs font-semibold text-brand-muted flex gap-2">
            <Link href="/" className="hover:text-primary">Home</Link>
            <span>/</span>
            <Link href="/tools" className="hover:text-primary">Tools</Link>
            <span>/</span>
            <span className="text-dark font-bold">SEO Header Checker</span>
          </nav>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight">
            SEO Meta, Canonical &amp; Response Header Checker
          </h1>
          <p className="mt-4 text-base text-brand-muted leading-relaxed">
            Paste any page&apos;s raw HTTP headers (from DevTools or <code className="rounded bg-white px-1.5 py-0.5 text-xs">curl -I</code>) alongside the HTML <code className="rounded bg-white px-1.5 py-0.5 text-xs">&lt;head&gt;</code> source to inspect search indexability locally in your browser without sending traffic through external proxies.
          </p>
        </header>

        <SeoHeaderCheckerClient />

        <section className="rounded-3xl border border-primary/15 bg-white p-8 shadow-xs space-y-4">
          <h2 className="text-2xl font-black text-dark">
            How to Diagnose Crawling &amp; Indexing Signals From HTTP Headers
          </h2>
          <p className="text-sm leading-relaxed text-brand-muted">
            When pages drop out of Google Search or sit in <em>&ldquo;Crawled &ndash; currently not indexed&rdquo;</em>, header mismatches often conflict with HTML tags. For instance, an upstream CDN or Next.js route header injecting <code className="rounded bg-surface px-1 py-0.5">X-Robots-Tag: noindex</code> overrides a visible <code className="rounded bg-surface px-1 py-0.5">&lt;meta name=&quot;robots&quot; content=&quot;index&quot;&gt;</code>. Similarly, pointing <code className="rounded bg-surface px-1 py-0.5">rel=&quot;canonical&quot;</code> at an apex non-www host that redirects to <code className="rounded bg-surface px-1 py-0.5">www</code> wastes crawl budget across two URLs.
          </p>
          <p className="text-sm leading-relaxed text-brand-muted">
            Explore our step-by-step guides on{" "}
            <Link href="/technical-seo/technical-seo-checklist-2026" className="font-bold text-primary underline">Technical SEO Checklist</Link>,{" "}
            <Link href="/technical-seo/what-is-technical-seo-2026" className="font-bold text-primary underline">What Is Technical SEO</Link>, or{" "}
            <Link href="/services/technical-seo" className="font-bold text-primary underline">request an engineering audit</Link>. More utilities: <Link href="/tools" className="font-bold text-primary underline">All Kraviona Tools</Link>.
          </p>
        </section>
      </div>
    </div>
  );
}
