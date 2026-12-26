"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, AlertTriangle, XCircle, ClipboardCheck } from "lucide-react";

const SAMPLE_HEADERS = `HTTP/2 200
content-type: text/html; charset=utf-8
x-robots-tag: index, follow
cache-control: public, s-maxage=300, stale-while-revalidate=86400`;

const SAMPLE_HEAD = `<title>Technical SEO Audit & Crawl Budget Guide | Kraviona</title>
<meta name="description" content="Identify and fix crawler blocks, stale chunk 404s, non-www canonicals, and SSR metadata gaps with practical Next.js engineering checks." />
<meta name="robots" content="index, follow" />
<link rel="canonical" href="https://www.kraviona.com/services/technical-seo" />
<meta property="og:image" content="https://www.kraviona.com/images/studio/technical-seo.webp" />
<h1>Technical SEO &amp; Architecture Audit</h1>`;

function parseAttr(tag, name) {
  const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i"));
  return (m ? (m[1] ?? m[2] ?? "") : "").trim();
}

export default function SeoHeaderCheckerClient() {
  const [rawHeaders, setRawHeaders] = useState(SAMPLE_HEADERS);
  const [rawHtml, setRawHtml] = useState(SAMPLE_HEAD);

  const report = useMemo(() => {
    const headerMap = new Map();
    for (const line of rawHeaders.split(/\r?\n/)) {
      const idx = line.indexOf(":");
      if (idx > 0) {
        headerMap.set(line.slice(0, idx).trim().toLowerCase(), line.slice(idx + 1).trim());
      }
    }

    const title = (rawHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "").replace(/\s+/g, " ").trim();
    const metas = rawHtml.match(/<meta\b[^>]*>/gi) || [];
    let description = "";
    let metaRobots = "";
    let ogImage = "";

    for (const tag of metas) {
      const name = parseAttr(tag, "name").toLowerCase();
      const prop = parseAttr(tag, "property").toLowerCase();
      const content = parseAttr(tag, "content");
      if (name === "description") description = content;
      if (name === "robots") metaRobots = content;
      if (prop === "og:image") ogImage = content;
    }

    const links = rawHtml.match(/<link\b[^>]*>/gi) || [];
    let canonical = "";
    const hreflangs = [];
    for (const tag of links) {
      const rel = parseAttr(tag, "rel").toLowerCase();
      if (rel === "canonical") canonical = parseAttr(tag, "href");
      if (rel === "alternate" && parseAttr(tag, "hreflang")) {
        hreflangs.push(parseAttr(tag, "hreflang"));
      }
    }

    const h1Count = (rawHtml.match(/<h1\b/gi) || []).length;
    const xRobots = headerMap.get("x-robots-tag") || "";
    const cacheCtrl = headerMap.get("cache-control") || "";

    const ldBlocks = [...rawHtml.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)];
    let jsonLdStatus = "Not provided";
    if (ldBlocks.length) {
      try {
        for (const b of ldBlocks) JSON.parse(b[1]);
        jsonLdStatus = `Valid JSON-LD (${ldBlocks.length} block${ldBlocks.length > 1 ? "s" : ""})`;
      } catch (e) {
        jsonLdStatus = `Invalid JSON syntax: ${e instanceof Error ? e.message : "parse error"}`;
      }
    }

    const checks = [
      {
        label: "Title Length",
        value: title ? `${title.length} chars — "${title}"` : "Missing <title>",
        status: !title ? "fail" : title.length >= 50 && title.length <= 60 ? "pass" : title.length <= 65 ? "warn" : "fail",
        hint: "Target 50–60 chars to avoid SERP truncation.",
      },
      {
        label: "Meta Description",
        value: description ? `${description.length} chars` : "Missing description",
        status: !description ? "warn" : description.length >= 135 && description.length <= 155 ? "pass" : description.length <= 160 ? "warn" : "fail",
        hint: "Target 135–155 chars aligned with page search intent.",
      },
      {
        label: "Canonical Tag",
        value: canonical || "Missing <link rel='canonical'>",
        status: !canonical ? "fail" : /^https:\/\/www\./i.test(canonical) ? "pass" : "warn",
        hint: "Must be self-referencing, HTTPS, and point to final canonical host.",
      },
      {
        label: "Robots / X-Robots-Tag",
        value: [xRobots && `Header: ${xRobots}`, metaRobots && `Meta: ${metaRobots}`].filter(Boolean).join(" | ") || "None specified (defaults to index, follow)",
        status: /noindex/i.test(`${xRobots} ${metaRobots}`) ? "warn" : "pass",
        hint: "Ensure indexable pages do not inherit an accidental noindex header.",
      },
      {
        label: "H1 Heading Count",
        value: `${h1Count} detected in input snippet`,
        status: h1Count === 1 ? "pass" : h1Count === 0 ? "warn" : "fail",
        hint: "Render exactly one SSR <h1> describing the primary topic.",
      },
      {
        label: "OG Image",
        value: ogImage || "Missing og:image",
        status: !ogImage || /placehold\.co|data:image\/svg|127\.0\.0\.1/i.test(ogImage) ? "fail" : "pass",
        hint: "Use a dedicated HTTPS PNG/JPG/WebP asset; never data:image/svg+xml or placeholders.",
      },
      {
        label: "Cache-Control",
        value: cacheCtrl || "Not set in header snippet",
        status: cacheCtrl ? "pass" : "warn",
        hint: "HTML routes benefit from short s-maxage + stale-while-revalidate for fast TTFB.",
      },
      {
        label: "JSON-LD & Hreflang",
        value: `${jsonLdStatus}${hreflangs.length ? ` | hreflang: ${hreflangs.join(", ")}` : ""}`,
        status: jsonLdStatus.startsWith("Invalid") ? "fail" : "pass",
        hint: "Validate structured data syntax before production deploys.",
      },
    ];

    return checks;
  }, [rawHeaders, rawHtml]);

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-primary/15 bg-white p-6 shadow-xs">
          <label htmlFor="seo-raw-headers" className="block text-sm font-black text-dark mb-2">
            HTTP Response Headers (paste from curl -I or DevTools)
          </label>
          <textarea
            id="seo-raw-headers"
            rows={7}
            value={rawHeaders}
            onChange={(e) => setRawHeaders(e.target.value)}
            className="w-full rounded-2xl border border-slate-200 bg-surface p-4 font-mono text-xs text-slate-800 outline-none focus:border-primary"
          />
        </div>
        <div className="rounded-3xl border border-primary/15 bg-white p-6 shadow-xs">
          <label htmlFor="seo-raw-html" className="block text-sm font-black text-dark mb-2">
            HTML Head / Body Excerpt (View Source snippet)
          </label>
          <textarea
            id="seo-raw-html"
            rows={7}
            value={rawHtml}
            onChange={(e) => setRawHtml(e.target.value)}
            className="w-full rounded-2xl border border-slate-200 bg-surface p-4 font-mono text-xs text-slate-800 outline-none focus:border-primary"
          />
        </div>
      </div>

      <div className="rounded-3xl border border-primary/15 bg-white p-6 sm:p-8 shadow-xs">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-6">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-black text-dark">Instant Client-Side Diagnostic Report</h2>
          </div>
          <span className="rounded-full bg-primary-tint px-3 py-1 text-xs font-bold text-primary">
            100% Local Browser Parsing
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {report.map((item) => {
            const Icon = item.status === "pass" ? CheckCircle2 : item.status === "warn" ? AlertTriangle : XCircle;
            const color = item.status === "pass" ? "text-emerald-700 bg-emerald-50 border-emerald-200" : item.status === "warn" ? "text-amber-700 bg-amber-50 border-amber-200" : "text-rose-700 bg-rose-50 border-rose-200";
            return (
              <div key={item.label} className={`rounded-2xl border p-4 ${color}`}>
                <div className="flex items-center gap-2 font-extrabold text-sm">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </div>
                <p className="mt-1.5 text-xs font-semibold break-words">{item.value}</p>
                <p className="mt-1 text-[11px] opacity-85">{item.hint}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
