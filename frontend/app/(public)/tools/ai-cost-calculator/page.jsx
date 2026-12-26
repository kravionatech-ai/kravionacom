import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema, webPageSchema } from "@/lib/schema";
import { buildMetadata } from "@/app/seoConfig";
import AiCostCalculatorClient from "@/components/Tools/AiCostCalculatorClient";

export const dynamic = "force-static";

const TITLE = "AI Agent & LLM Workflow Cost Calculator | Kraviona";
const DESC =
  "Model monthly USD and INR LLM token expenses using your exact request volume, input/output sizes, response caching hit percentage, and retry overhead.";

export const metadata = buildMetadata({
  title: { absolute: TITLE },
  description: DESC,
  path: "/tools/ai-cost-calculator",
  image: "/images/studio/ai-automation.webp",
  imageAlt: "AI Workflow and Token Cost Calculator by Kraviona",
});

export default function AiCostCalculatorPage() {
  return (
    <div className="min-h-screen bg-surface pt-28 pb-20 text-dark">
      <JsonLd
        data={[
          webPageSchema({
            type: "WebApplication",
            url: "https://www.kraviona.com/tools/ai-cost-calculator",
            name: TITLE,
            description: DESC,
            image: "https://www.kraviona.com/images/studio/ai-automation.webp",
          }),
          breadcrumbSchema([
            { name: "Home", url: "https://www.kraviona.com" },
            { name: "Tools", url: "https://www.kraviona.com/tools" },
            { name: "AI Cost Calculator", url: "https://www.kraviona.com/tools/ai-cost-calculator" },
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
            <span className="text-dark font-bold">AI Cost Calculator</span>
          </nav>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight">
            AI Workflow &amp; LLM Token Cost Calculator
          </h1>
          <p className="mt-4 text-base text-brand-muted leading-relaxed">
            Estimate realistic API inference budgets before deploying AI chatbots, RAG pipelines, or CRM routing automations in production. Adjust token sizes, retry overhead, and caching rates using your provider&apos;s published per-million-token pricing.
          </p>
        </header>

        <AiCostCalculatorClient />

        <section className="rounded-3xl border border-primary/15 bg-white p-8 shadow-xs space-y-4">
          <h2 className="text-2xl font-black text-dark">
            Practical Architecture Controls That Cut Token Spend Without Hurting Accuracy
          </h2>
          <p className="text-sm leading-relaxed text-brand-muted">
            Production AI automation systems often spend most of their token budget on oversized retrieved context rather than final answers. Before calling a frontier model, filter structured requests with deterministic rules in Express or Next.js, trim repetitive boilerplate from retrieved knowledge chunks, cache high-frequency FAQ responses, and enforce bounded output schemas.
          </p>
          <p className="text-sm leading-relaxed text-brand-muted">
            Continue reading our buyer guide on{" "}
            <Link href="/ai-and-automation/ai-automation-agency-india" className="font-bold text-primary underline">evaluating AI automation proposals</Link>,{" "}
            <Link href="/ai-and-automation/ai-workflow-automation-for-businesses" className="font-bold text-primary underline">business workflow automation</Link>, or inspect our{" "}
            <Link href="/services/ai-automation" className="font-bold text-primary underline">AI Automation Services</Link> and{" "}
            <Link href="/tools" className="font-bold text-primary underline">All Engineering Tools</Link>.
          </p>
        </section>
      </div>
    </div>
  );
}
