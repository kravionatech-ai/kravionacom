import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema, webPageSchema } from "@/lib/schema";
import { buildMetadata } from "@/app/seoConfig";
import CwvChecklistClient from "@/components/Tools/CwvChecklistClient";

export const dynamic = "force-static";

const TITLE = "Core Web Vitals & Deploy Gate Checklist | Kraviona";
const DESC =
  "Interactive release checklist covering LCP, INP, CLS, Next.js static chunk retention, Cloudflare verified crawler rules, and canonical validation.";

export const metadata = buildMetadata({
  title: { absolute: TITLE },
  description: DESC,
  path: "/tools/cwv-checklist",
  image: "/images/studio/web-performance-optimization.webp",
  imageAlt: "Core Web Vitals and Deployment Gate Checklist by Kraviona",
});

export default function CwvChecklistPage() {
  return (
    <div className="min-h-screen bg-surface pt-28 pb-20 text-dark">
      <JsonLd
        data={[
          webPageSchema({
            type: "WebApplication",
            url: "https://www.kraviona.com/tools/cwv-checklist",
            name: TITLE,
            description: DESC,
            image: "https://www.kraviona.com/images/studio/web-performance-optimization.webp",
          }),
          breadcrumbSchema([
            { name: "Home", url: "https://www.kraviona.com" },
            { name: "Tools", url: "https://www.kraviona.com/tools" },
            { name: "CWV Checklist", url: "https://www.kraviona.com/tools/cwv-checklist" },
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
            <span className="text-dark font-bold">CWV Checklist</span>
          </nav>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight">
            Core Web Vitals &amp; Production Deploy Checklist
          </h1>
          <p className="mt-4 text-base text-brand-muted leading-relaxed">
            Run through these Core Web Vitals, Next.js static chunk retention, and search-engine crawlability checks before shipping a new production build on EC2, Nginx, or Cloudflare.
          </p>
        </header>

        <CwvChecklistClient />

        <section className="rounded-3xl border border-primary/15 bg-white p-8 shadow-xs space-y-4">
          <h2 className="text-2xl font-black text-dark">
            Why Performance Engineering and Deployment Hygiene Work Together
          </h2>
          <p className="text-sm leading-relaxed text-brand-muted">
            Even fast React components fail Core Web Vitals or lose organic traffic if deploys delete hashed JavaScript bundles while cached HTML still references older chunk filenames, or if database connection pools spin up cold on SSR requests. Archiving previous build static assets alongside on-demand HTML revalidation eliminates mid-release 404 spikes while keeping Largest Contentful Paint and Interaction to Next Paint predictable.
          </p>
          <p className="text-sm leading-relaxed text-brand-muted">
            Read our full walkthrough on{" "}
            <Link href="/next-gen-web-development/core-web-vitals-2026-guide" className="font-bold text-primary underline">Core Web Vitals optimization</Link>,{" "}
            <Link href="/category/web-performance" className="font-bold text-primary underline">Web Performance guides</Link>, or explore{" "}
            <Link href="/services/web-performance-optimization" className="font-bold text-primary underline">Web Performance Optimization Services</Link> and{" "}
            <Link href="/tools" className="font-bold text-primary underline">All Engineering Tools</Link>.
          </p>
        </section>
      </div>
    </div>
  );
}
