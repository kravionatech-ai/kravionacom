"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";

const VARIANTS = {
  blog: {
    eyebrow: "Turn Insights Into Action",
    headingPrefix: "Ready to scale your",
    headingHighlight: "digital presence?",
    description:
      "Our engineering team at Kraviona applies these practical strategies every day. Let's collaborate to build dependable software, automate workflows, and grow organic visibility.",
  },
  about: {
    eyebrow: "Work With Kraviona",
    headingPrefix: "Ready to build your",
    headingHighlight: "next software product?",
    description:
      "Speak directly with our engineering team to plan your architecture, timelines, and budget—with clear milestones from day one.",
  },
};

const BlogCTA = ({ variant = "blog" }) => {
  const copy = VARIANTS[variant] || VARIANTS.blog;

  return (
    <section className="py-20 md:py-24 bg-gradient-to-br from-[#e8f2f4] via-[#f5f7f8] to-[#fff0e9] font-sans relative overflow-hidden border-y border-gray-200/80">
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-[20%] -right-[10%] w-[500px] h-[500px] rounded-full border border-primary/10 opacity-40" />
        <div className="absolute -top-[15%] -right-[5%] w-[400px] h-[400px] rounded-full border border-primary/10 opacity-40" />
        <div className="absolute bottom-0 left-[10%] w-96 h-96 bg-[#E8622A] rounded-full opacity-5 blur-[100px]" />
      </div>

      <div className="max-w-7xl mx-auto px-6 lg:px-8 relative z-10">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="max-w-2xl text-center lg:text-left"
          >
            <div className="flex items-center justify-center lg:justify-start gap-3 mb-4">
              <span className="w-8 h-[2px] bg-[#E8622A]" />
              <span className="text-[#E8622A] font-bold tracking-[0.22em] text-xs uppercase">
                {copy.eyebrow}
              </span>
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-dark tracking-tight mb-5 leading-[1.1]">
              {copy.headingPrefix}{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#E8622A] to-[#C85A3C]">
                {copy.headingHighlight}
              </span>
            </h2>

            <p className="text-base sm:text-lg text-brand-muted leading-relaxed max-w-xl mx-auto lg:mx-0">
              {copy.description}
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="flex flex-col sm:flex-row items-center gap-3.5 w-full lg:w-auto"
          >
            <Link
              href="/contact"
              className="w-full sm:w-auto px-7 py-3.5 bg-[#E8622A] text-white rounded-xl font-bold text-sm hover:bg-[#B84A1A] transition-all shadow-brand-sm flex items-center justify-center gap-2 group"
            >
              Start a Project
              <span className="w-5 h-[2px] bg-white group-hover:w-7 transition-all duration-300" />
            </Link>

            <Link
              href="/pricing"
              className="w-full sm:w-auto px-7 py-3.5 bg-white border border-primary/25 text-primary rounded-xl font-bold text-sm hover:bg-primary hover:text-white transition-all shadow-brand-sm flex items-center justify-center"
            >
              View Pricing
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default BlogCTA;
