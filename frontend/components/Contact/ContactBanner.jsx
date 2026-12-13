"use client";

import Image from "next/image";
import Link from "next/link";
import React from "react";
import { motion } from "framer-motion";
import { Mail, PhoneCall, MessageCircle, ChevronRight, ShieldCheck, Clock } from "lucide-react";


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
    "Tell us what you want to build, automate, or optimize. You speak directly with senior engineers—no sales layers, no vague estimates.";

  return (
    <section className="relative w-full overflow-hidden border-b border-primary/10 bg-hero-gradient py-10 md:py-14 font-sans">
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
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="max-w-3xl"
        >
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-muted"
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

          <span className="inline-flex items-center gap-2 rounded-full border border-accent-dark/20 bg-accent-tint px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-accent-dark">
            {badge}
          </span>

          <h1 className="mt-5 text-4xl font-black tracking-tight text-dark sm:text-5xl lg:text-6xl leading-[1.1]">
            {renderHighlightedTitle(title, highlight)}
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-brand-muted sm:text-lg">
            {subtitle}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4 text-xs font-semibold text-primary">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/85 px-3 py-1.5 border border-primary/10 shadow-xs">
              <Clock className="h-3.5 w-3.5 text-accent-dark" />
              Reply within 1 business day
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/85 px-3 py-1.5 border border-primary/10 shadow-xs">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              NDA available before discovery
            </span>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href="mailto:contact@kraviona.com"
              className="inline-flex items-center gap-2.5 rounded-full border border-primary/15 bg-white px-4 py-2.5 text-sm font-semibold text-dark shadow-brand-sm transition hover:border-primary/40 hover:text-primary"
            >
              <Mail className="h-4 w-4 text-accent-dark" />
              contact@kraviona.com
            </a>

            <a
              href="tel:+919608553167"
              className="inline-flex items-center gap-2.5 rounded-full border border-primary/15 bg-white px-4 py-2.5 text-sm font-semibold text-dark shadow-brand-sm transition hover:border-accent-dark/40 hover:text-accent-dark"
            >
              <PhoneCall className="h-4 w-4 text-accent-dark" />
              +91 96085 53167
            </a>

            <a
              href="https://wa.me/919608553167"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 rounded-full border border-emerald-600/20 bg-emerald-50/90 px-4 py-2.5 text-sm font-semibold text-emerald-800 shadow-brand-sm transition hover:bg-emerald-100"
            >
              <MessageCircle className="h-4 w-4 text-emerald-700" />
              WhatsApp Chat
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default ContactBanner;
