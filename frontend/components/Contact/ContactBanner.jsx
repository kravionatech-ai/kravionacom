"use client";

import Image from "next/image";
import Link from "next/link";
import React from "react";
import { motion } from "framer-motion";
import { Mail, PhoneCall, MessageCircle, ChevronRight, ArrowDown, ShieldCheck, Clock } from "lucide-react";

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

const ContactBanner = ({ dynamicHero }) => {
  const badge = dynamicHero?.badge || "Start a Conversation";
  const title = dynamicHero?.title || "Contact Kraviona";
  const highlight = dynamicHero?.highlight || "Start Your Next Build";
  const subtitle =
    dynamicHero?.subtitle ||
    "Tell us what you want to build, automate, or optimize. You speak directly with senior engineers—no sales layers.";

  return (
    <section className="relative w-full overflow-hidden border-b border-primary/10 bg-hero-gradient py-7 md:py-9 font-sans">
      <div className="absolute inset-0 z-0">
        <Image
          src="/images/office/contact-consultation.webp"
          alt="Kraviona engineering team consultation"
          fill
          className="object-cover opacity-10"
          priority
          fetchPriority="high"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-surface via-surface/95 to-primary-tint/70" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1340px] px-6 sm:px-8 lg:px-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"
        >
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-3">
              <nav
                aria-label="Breadcrumb"
                className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-muted"
              >
                <Link
                  href="/"
                  className="hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                >
                  Home
                </Link>
                <ChevronRight className="h-3.5 w-3.5 text-accent-dark" aria-hidden="true" />
                <span className="text-primary" aria-current="page">
                  Contact
                </span>
              </nav>
              <span className="text-primary/25">•</span>
              <span className="inline-flex items-center rounded-full border border-accent-dark/20 bg-accent-tint px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-accent-dark">
                {badge}
              </span>
            </div>

            <h1 className="mt-3 text-3xl font-black tracking-tight text-dark sm:text-4xl lg:text-5xl leading-[1.1]">
              {renderHighlightedTitle(title, highlight)}
            </h1>

            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-brand-muted sm:text-base">
              {subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href="#contact-form"
              className="inline-flex items-center gap-1.5 rounded-full bg-accent-dark px-4 py-2 text-xs font-bold text-white shadow-brand-sm transition hover:brightness-95"
            >
              Start Inquiry
              <ArrowDown className="h-3.5 w-3.5" />
            </a>
            <a
              href="mailto:contact@kraviona.com"
              className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-white px-3.5 py-2 text-xs font-semibold text-dark shadow-2xs transition hover:border-primary/40 hover:text-primary"
            >
              <Mail className="h-3.5 w-3.5 text-accent-dark" />
              contact@kraviona.com
            </a>
            <a
              href="tel:+919608553167"
              className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-white px-3.5 py-2 text-xs font-semibold text-dark shadow-2xs transition hover:border-accent-dark/40 hover:text-accent-dark"
            >
              <PhoneCall className="h-3.5 w-3.5 text-accent-dark" />
              +91 96085 53167
            </a>
            <a
              href="https://wa.me/919608553167"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/20 bg-emerald-50/90 px-3.5 py-2 text-xs font-semibold text-emerald-800 shadow-2xs transition hover:bg-emerald-100"
            >
              <MessageCircle className="h-3.5 w-3.5 text-emerald-700" />
              WhatsApp
            </a>
            <span className="hidden xl:inline-flex items-center gap-1 text-[11px] font-semibold text-primary ml-1">
              <Clock className="h-3.5 w-3.5 text-accent-dark" /> &lt;24h Reply
              <span className="mx-1 text-primary/30">|</span>
              <ShieldCheck className="h-3.5 w-3.5 text-primary" /> NDA Ready
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default ContactBanner;
