import Link from "next/link";
import { ArrowRight, Calculator, CheckSquare, FileSearch } from "lucide-react";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema, webPageSchema } from "@/lib/schema";
import { buildMetadata } from "@/app/seoConfig";

export const dynamic = "force-static";

const TITLE = "Free SEO, AI Cost & Performance Engineering Tools | Kraviona";
const DESC =
  "Use Kraviona's free browser-based engineering utilities: inspect SEO meta and response headers, calculate AI API workflow costs, and verify Core Web Vitals launch gates.";

export const metadata = buildMetadata({
  title: { absolute: TITLE },
  description: DESC,
  path: "/tools",
  image: "/images/studio/services.webp",
  imageAlt: "Free engineering, SEO, and AI cost calculation tools by Kraviona",
});

const TOOLS = [
  {
    href: "/tools/seo-header-checker",
    title: "SEO Meta, Canonical & Header Checker",
    summary:
      "Paste HTML head markup and HTTP response headers to validate title/description length, self canonicals, X-Robots-Tag directives, OG images, and JSON-LD syntax.",
    icon: FileSearch,
    serviceHref: "/services/technical-seo",
    serviceLabel: "Technical SEO Services",
  },
  {
    href: "/tools/ai-cost-calculator",
    title: "AI Workflow & Token Cost Calculator",
    summary:
      "Estimate monthly USD and INR model budgets from daily workflow volume, average input/output tokens, caching hit rates, and retry overhead.",
    icon: Calculator,
    serviceHref: "/services/ai-automation",
    serviceLabel: "AI Automation Services",
  },
  {
    href: "/tools/cwv-checklist",
    title: "Core Web Vitals & Deploy Gate Checklist",
    summary:
      "Verify LCP, INP, CLS, Next.js static chunk retention, crawler access, and canonical hygiene before releasing production changes.",
    icon: CheckSquare,
    serviceHref: "/services/web-performance-optimization",
    serviceLabel: "Web Performance Optimization",
  },
];

export default function ToolsHubPage() {
  return (
    <div className="min-h-screen bg-surface pt-28 pb-20 text-dark">
      <JsonLd
        data={[
          webPageSchema({
            type: "CollectionPage",
            url: "https://www.kraviona.com/tools",
            name: TITLE,
            description: DESC,
            image: "https://www.kraviona.com/images/studio/services.webp",
          }),
          breadcrumbSchema([
            { name: "Home", url: "https://www.kraviona.com" },
            { name: "Tools", url: "https://www.kraviona.com/tools" },
          ]),
        ]}
      />

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-12">
        <header className="max-w-3xl">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-accent-dark">
            Free Engineering Utilities
          </p>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
            Technical SEO, AI Budgeting &amp; Web Performance Tools
          </h1>
          <p className="mt-4 text-base leading-relaxed text-brand-muted sm:text-lg">
            Every diagnostic helper below runs locally inside your browser without storing pasted snippets or external credentials. Built by Kraviona engineers for teams maintaining fast Next.js web apps, search-clean HTML, and predictable LLM automation pipelines.
          </p>
        </header>

        <section className="grid gap-6 md:grid-cols-3">
          {TOOLS.map((tool) => {
            const Icon = tool.icon;
            return (
              <article
                key={tool.href}
                className="flex flex-col justify-between rounded-3xl border border-primary/15 bg-white p-7 shadow-xs"
              >
                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-tint text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-5 text-xl font-black text-dark">{tool.title}</h2>
                  <p className="mt-3 text-sm leading-relaxed text-brand-muted">
                    {tool.summary}
                  </p>
                </div>

                <div className="mt-6 space-y-3 border-t border-slate-100 pt-4">
                  <Link
                    href={tool.href}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent-dark px-4 py-2.5 text-xs font-bold text-white hover:brightness-95 transition"
                  >
                    Open Tool <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href={tool.serviceHref}
                    className="block text-center text-xs font-semibold text-primary hover:underline"
                  >
                    Related: {tool.serviceLabel}
                  </Link>
                </div>
              </article>
            );
          })}
        </section>

        <section className="rounded-3xl border border-primary/15 bg-white p-8 shadow-xs space-y-4">
          <h2 className="text-2xl font-black text-dark">
            Why We Built Lightweight Client-Side Engineering Checks
          </h2>
          <p className="text-sm sm:text-base leading-relaxed text-brand-muted">
            Traffic drops and sluggish web releases rarely come from secret search algorithm tweaks. In real audits of Next.js and MERN production sites, lost organic visibility almost always comes down to inspectable basics: overly aggressive bot rules blocking verified crawlers, missing canonical headers, oversized meta titles, expired static chunks after a deployment, or uncached API queries raising Time to First Byte.
          </p>
          <p className="text-sm sm:text-base leading-relaxed text-brand-muted">
            Pair these tools with our full technical guides—including{" "}
            <Link href="/technical-seo/fix-crawl-budget-waste-technical-seo-guide-2026" className="font-bold text-primary underline">
              fixing crawl budget waste
            </Link>
            ,{" "}
            <Link href="/next-gen-web-development/core-web-vitals-2026-guide" className="font-bold text-primary underline">
              Core Web Vitals optimization
            </Link>
            , and{" "}
            <Link href="/instant-website-development-deployment" className="font-bold text-primary underline">
              rapid scoped website deployments
            </Link>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
