"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ChevronRight } from "lucide-react";


function renderHighlightedTitle(title, highlight) {
  if (!highlight) return title;
  const idx = title.toLowerCase().lastIndexOf(highlight.toLowerCase());
  if (idx !== -1) {
    const before = title.slice(0, idx);
    const matched = title.slice(idx, idx + highlight.length);
    const after = title.slice(idx + highlight.length);
    return (
      <>
        {before}
        <span className="bg-gradient-to-r from-[#E8622A] to-[#C85A3C] bg-clip-text text-transparent">
          {matched}
        </span>
        {after}
      </>
    );
  }
  return (
    <>
      {title}{" "}
      <span className="bg-gradient-to-r from-[#E8622A] to-[#C85A3C] bg-clip-text text-transparent">
        {highlight}
      </span>
    </>
  );
}

const AboutBanner = ({ dynamicHero }) => {
  const badge = dynamicHero?.badge || "About Kraviona";
  const headline = dynamicHero?.title || "Engineering software";
  const highlight = dynamicHero?.highlight || "built to scale with AI.";
  const subtitle =
    dynamicHero?.subtitle ||
    "Kraviona is an AI-first software engineering studio in Delhi NCR. We partner with founders and growing teams to ship resilient web platforms, practical automation workflows, and search-ready digital products.";

  return (
    <section className="relative overflow-hidden border-b border-primary/10 bg-hero-gradient py-12 md:py-16 font-sans">
      <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-10 h-80 w-80 rounded-full bg-accent/10 blur-3xl" />

      <div className="relative z-10 mx-auto max-w-5xl px-6 text-center lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
        >
          <nav
            aria-label="Breadcrumb"
            className="mb-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-muted"
          >
            <Link href="/" className="hover:text-primary transition-colors">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-accent-dark" aria-hidden="true" />
            <span className="text-primary" aria-current="page">
              About Us
            </span>
          </nav>

          <div className="mb-5 flex items-center justify-center gap-3">
            <span className="h-[2px] w-10 bg-accent-dark" />
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-accent-dark">
              {badge}
            </span>
            <span className="h-[2px] w-10 bg-accent-dark" />
          </div>

          <h1 className="mx-auto max-w-4xl text-4xl font-black tracking-tight text-dark sm:text-5xl lg:text-6xl leading-[1.1]">
            {renderHighlightedTitle(headline, highlight)}
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-brand-muted sm:text-lg">
            {subtitle}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/contact"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent-dark px-6 py-3 text-sm font-bold text-white shadow-brand-sm transition hover:brightness-95"
            >
              Start a Project
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/team"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-primary/20 bg-white px-6 py-3 text-sm font-bold text-primary transition hover:border-primary hover:bg-primary-tint"
            >
              Meet the Team
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default AboutBanner;
