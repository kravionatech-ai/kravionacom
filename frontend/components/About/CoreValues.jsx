"use client";

import React from "react";
import { motion } from "framer-motion";
import { Layers, Users, TrendingUp } from "lucide-react";

const values = [
  {
    num: "01",
    title: "Built to Hold Up Under Scale",
    desc: "We write modular, readable code with clear API contracts, strict access controls, and strong Core Web Vitals—avoiding shortcuts that create expensive rewrites six months later.",
    icon: Layers,
  },
  {
    num: "02",
    title: "Direct Collaboration, No Layers",
    desc: "You work directly with the engineers writing and architecting your system. Expect clear sprint demos, written trade-offs, and honest timelines instead of middleman delays.",
    icon: Users,
  },
  {
    num: "03",
    title: "Technology Tied to Real ROI",
    desc: "Every AI workflow, custom dashboard, or technical SEO fix must save real hours, improve conversion speed, or grow qualified organic traffic—not sit unused on a staging link.",
    icon: TrendingUp,
  },
];

const CoreValues = () => {
  return (
    <section className="border-b border-primary/10 bg-surface py-14 md:py-16 font-sans">
      <div className="mx-auto max-w-[1340px] px-6 sm:px-8 lg:px-10">
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-[0.22em] text-accent-dark">
            How We Work
          </span>
          <h2 className="mt-2 text-3xl font-black tracking-tight text-dark sm:text-4xl">
            Our Core <span className="text-accent-dark">Principles</span>
          </h2>
          <p className="mt-3 text-sm text-brand-muted sm:text-base">
            Three operating commitments that guide every architecture decision and client milestone at Kraviona.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {values.map((value, idx) => {
            const Icon = value.icon;
            return (
              <motion.div
                key={value.num}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                className="flex flex-col rounded-3xl border border-primary/15 bg-white p-8 shadow-xs transition-all duration-300 hover:border-primary/40 hover:shadow-card"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-tint text-accent-dark">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-black tracking-widest text-primary/40">
                    {value.num}
                  </span>
                </div>
                <h3 className="mt-6 text-xl font-extrabold text-dark">
                  {value.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-brand-muted">
                  {value.desc}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default CoreValues;
