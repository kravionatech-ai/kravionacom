"use client";

import React, { useMemo, useState } from "react";
import { CheckSquare, Copy, Check } from "lucide-react";

const CHECKLIST_ITEMS = [
  { id: "lcp-hero", group: "LCP & Loading", label: "Preload hero image and avoid hiding primary <h1> or CTA behind client opacity/loading gates." },
  { id: "lcp-ttfb", group: "LCP & Loading", label: "Keep HTML TTFB fast via ISR / cache-control s-maxage + stale-while-revalidate and DB connection pooling." },
  { id: "lcp-img", group: "LCP & Loading", label: "Serve properly sized WebP/AVIF assets and replace all external unwhitelisted hotlinks or placeholder URLs." },
  { id: "inp-main", group: "INP & Hydration", label: "Split heavy admin editors and third-party scripts so marketing pages hydrate without long main-thread tasks." },
  { id: "cls-space", group: "CLS & Visual Stability", label: "Reserve explicit aspect ratios on images and prevent sticky banners from overlapping floating controls or hero CTAs." },
  { id: "deploy-chunks", group: "Production Deploy Safety", label: "Archive previous .next/static JS/CSS chunk hashes across deploys and purge HTML cache on release to eliminate chunk 404s." },
  { id: "crawl-bots", group: "Crawlability & Edge", label: "Verify Googlebot/Bingbot and SEO audit bots get 200 OK using verified CDN signals (overwrite spoofable headers at edge)." },
  { id: "canon-host", group: "Canonical & Redirects", label: "Serve single-hop 301/308 redirects for non-www and alternate subdomains, with self canonical tags and zero chains." },
];

export default function CwvChecklistClient() {
  const [checked, setChecked] = useState(() => new Set(["lcp-hero", "lcp-ttfb"]));
  const [copied, setCopied] = useState(false);

  const toggle = (id) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const progress = useMemo(
    () => Math.round((checked.size / CHECKLIST_ITEMS.length) * 100),
    [checked],
  );

  const copyMarkdown = async () => {
    const lines = [
      "# Core Web Vitals & Deployment Readiness Report",
      `Completed: ${checked.size}/${CHECKLIST_ITEMS.length} (${progress}%)`,
      "",
      ...CHECKLIST_ITEMS.map(
        (item) => `- [${checked.has(item.id) ? "x" : " "}] **${item.group}**: ${item.label}`,
      ),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="rounded-3xl border border-primary/15 bg-white p-6 sm:p-8 shadow-xs space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <CheckSquare className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-black text-dark">Interactive Launch Gate Checklist</h2>
          </div>
          <p className="mt-1 text-xs text-brand-muted">
            {checked.size} of {CHECKLIST_ITEMS.length} engineering checks completed ({progress}%)
          </p>
        </div>

        <button
          type="button"
          onClick={copyMarkdown}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white hover:bg-primary-hover transition"
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copied Markdown" : "Copy Report as Markdown"}
        </button>
      </div>

      <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface">
        <div
          className="h-full bg-primary transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="space-y-3">
        {CHECKLIST_ITEMS.map((item) => {
          const active = checked.has(item.id);
          return (
            <label
              key={item.id}
              className={`flex items-start gap-3.5 rounded-2xl border p-4 cursor-pointer transition ${
                active
                  ? "border-emerald-200 bg-emerald-50/60"
                  : "border-slate-200 bg-surface hover:border-primary/30"
              }`}
            >
              <input
                type="checkbox"
                checked={active}
                onChange={() => toggle(item.id)}
                className="mt-1 h-4 w-4 rounded text-primary"
              />
              <div>
                <span className="block text-[10px] font-black uppercase tracking-widest text-accent-dark">
                  {item.group}
                </span>
                <span className="mt-0.5 block text-sm font-medium text-dark leading-relaxed">
                  {item.label}
                </span>
              </div>
            </label>
          );
        })}
      </div>
    </div>
  );
}
