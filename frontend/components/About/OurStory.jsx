"use client";

import React from "react";
import { motion } from "framer-motion";

const stats = [
  { value: "Delhi", label: "Location", detail: "East Delhi, India" },
  { value: "MERN", label: "Application stack", detail: "MongoDB, Express, React and Node.js" },
  { value: "SEO", label: "Technical reviews", detail: "Rendering, internal links and canonical URLs" },
  { value: "API", label: "Integration", detail: "Connecting applications and workflows" },
];

const OurStory = () => {
  return (
    <section className="border-b border-primary/10 bg-white py-14 md:py-16 font-sans">
      <div className="mx-auto max-w-[1340px] px-6 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-12 lg:gap-16">
          {/* Left: The Story */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-6"
          >
            <span className="text-xs font-bold uppercase tracking-[0.22em] text-accent-dark">
              Our Approach
            </span>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-primary sm:text-4xl lg:text-5xl leading-tight">
              The engineering thinking behind{" "}
              <span className="font-serif italic font-medium text-accent-dark">
                what we ship.
              </span>
            </h2>

            <div className="mt-6 space-y-5 text-base leading-relaxed text-brand-muted sm:text-lg">
              <p>
                Kraviona was started with a straightforward goal: turn modern software and AI into dependable business tools rather than fragile demos. Many companies are pitched heavy hype, yet still struggle with slow websites, disconnected workflows, and messy codebases.
              </p>
              <p>
                We focus on clean fundamentals—fast Next.js and MERN architectures, practical LLM and workflow automations, clear API design, and built-in technical SEO—so every system stays easy to maintain and ready to grow.
              </p>
              <p>
                From startups launching a focused MVP in Noida or Delhi NCR to established teams fixing crawlability bottlenecks and legacy slowness, our engineers manage architecture, implementation, deployment, and post-launch monitoring under one clear technical roof.
              </p>

              <blockquote className="mt-8 rounded-2xl border-l-4 border-accent-dark bg-surface p-5">
                <p className="text-base font-bold text-primary sm:text-lg">
                  &ldquo;Clean architecture, measurable outcomes, and zero black-box engineering.&rdquo;
                </p>
              </blockquote>
            </div>
          </motion.div>

          {/* Right: Structured Metrics Grid */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-6"
          >
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="group rounded-3xl border border-primary/15 bg-surface p-7 transition-all duration-300 hover:border-accent-dark/40 hover:bg-white hover:shadow-card"
              >
                <span className="block text-3xl font-black text-primary transition-colors group-hover:text-accent-dark sm:text-4xl">
                  {stat.value}
                </span>
                <span className="mt-2 block text-sm font-bold text-dark">
                  {stat.label}
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-brand-muted">
                  {stat.detail}
                </span>
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default OurStory;
