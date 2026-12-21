"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { API_URL } from "@/utils/api";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 80, damping: 20 },
  },
};

const SERVICE_HUB_LINKS = [
  { name: "AI & Automation Services", href: "/services/ai-automation" },
  { name: "Technical SEO & AEO/GEO", href: "/services/technical-seo" },
  { name: "MERN Stack Development", href: "/services/mern-stack-development" },
  { name: "Next.js Web Engineering", href: "/services/nextjs-development" },
  { name: "SaaS MVP Development", href: "/services/saas-development" },
];

const CategoryDiscovery = ({ initialCategories = [] }) => {
  const [categories, setCategories] = useState(initialCategories);
  const [isLoading, setIsLoading] = useState(initialCategories.length === 0);

  useEffect(() => {
    if (initialCategories.length > 0) return;

    const fetchCategories = async () => {
      try {
        const response = await fetch(`${API_URL}/categories`, {
          cache: "no-store",
          headers: { Accept: "application/json" },
        });

        const data = response.ok ? await response.json() : null;

        if (data?.success) {
          const publicCategories = Array.isArray(data.data)
            ? data.data
            : Array.isArray(data.categories)
              ? data.categories
              : [];
          const formattedCategories = publicCategories.map((cat) => ({
            _id: cat._id,
            name: cat.name,
            slug: cat.slug,
            count: cat.postCount || 0,
            link: `/category/${cat.slug}`,
            description: cat.description || "",
          }));
          setCategories(formattedCategories);
        }
      } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error("Failed to fetch categories:", error);
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchCategories();
  }, [initialCategories.length]);

  return (
    <section className="py-24 bg-[#F5F7F8] font-sans relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div className="space-y-4 max-w-3xl">
            <div className="flex items-center gap-3">
              <span className="w-8 h-[2px] bg-[#E8622A]"></span>
              <span className="text-[#E8622A] font-bold tracking-[0.2em] text-[10px] uppercase">
                Explore Topics
              </span>
            </div>
            <h1 className="text-4xl md:text-5xl font-black text-[#1A2E33] tracking-tight">
              Browse by{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#2A4A52] to-[#E8622A]">
                Category
              </span>
            </h1>
            <p className="text-base text-[#48666E] leading-relaxed">
              Explore Kraviona&apos;s organized engineering and digital growth topic hubs. Each category brings together production-tested playbooks across autonomous AI agents, Next.js and MERN stack architecture, Technical SEO, Core Web Vitals optimization, cloud infrastructure, and Web3 systems—written by the engineers building these platforms for high-growth teams.
            </p>
          </div>

          <div className="hidden md:block flex-grow border-b border-dashed border-gray-200 ml-8 mb-4"></div>
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <div className="w-8 h-8 border-4 border-[#2A4A52]/20 border-t-[#2A4A52] rounded-full animate-spin"></div>
          </div>
        ) : (
          /* Category Cards */
          <motion.div
            variants={containerVariants}
            initial={initialCategories.length > 0 ? "visible" : "hidden"}
            whileInView="visible"
            viewport={{ once: true, amount: 0.1 }}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {categories.map((category, idx) => (
              <motion.div
                key={`${category.name}-${idx}`}
                variants={cardVariants}
              >
                <Link
                  href={category.link}
                  className="group block min-h-32 rounded-xl border border-gray-200 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#E8622A]/40 hover:shadow-[0_18px_35px_rgba(42,74,82,0.08)]"
                >
                  <h2 className="truncate text-2xl font-black capitalize tracking-tight text-[#1A2E33] transition-colors group-hover:text-[#E8622A]">
                    {category.name}
                  </h2>

                  {category.description ? (
                    <p className="mt-2 line-clamp-2 text-sm text-[#5C7A82] leading-relaxed">
                      {category.description}
                    </p>
                  ) : null}

                  <span className="mt-5 inline-flex rounded-md bg-[#E8622A]/10 px-3 py-1.5 text-[11px] font-black uppercase tracking-widest text-[#E8622A]">
                    {category.count > 0 ? (category.count === 1 ? "1 Article" : category.count + " Articles") : "Browse articles"}
                  </span>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        )}

        {/* Service Hub Cross-Links */}
        <div className="mt-16 rounded-2xl border border-gray-200 bg-white p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-black uppercase tracking-widest text-[#E8622A] mb-2">
                From Insights to Implementation
              </p>
              <h2 className="text-2xl font-black text-[#1A2E33] mb-2">
                Need engineering support for your next launch?
              </h2>
              <p className="text-sm text-[#5C7A82] leading-relaxed">
                Turn technical guides into shipped software. Partner with Kraviona for custom full-stack web apps, AI workflow automation, SaaS MVPs, and technical SEO audits.
              </p>
            </div>
            <Link
              href="/services"
              className="shrink-0 inline-flex items-center justify-center rounded-xl bg-[#1A2E33] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#E8622A] transition-colors"
            >
              Explore All Services
            </Link>
          </div>
          <div className="mt-6 flex flex-wrap gap-2.5 pt-6 border-t border-gray-100">
            {SERVICE_HUB_LINKS.map((svc) => (
              <Link
                key={svc.href}
                href={svc.href}
                className="rounded-full border border-[#2A4A52]/20 bg-[#F5F7F8] px-4 py-1.5 text-xs font-bold text-[#2A4A52] hover:bg-[#2A4A52] hover:text-white transition-colors"
              >
                {svc.name}
              </Link>
            ))}
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="mt-12 text-center">
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 text-[11px] font-black text-gray-500 uppercase tracking-[0.2em] group hover:text-[#1A2E33] transition-colors"
          >
            Looking for something specific?
            <span className="text-[#E8622A] border-b border-[#E8622A] pb-0.5 group-hover:border-[#1A2E33] group-hover:text-[#1A2E33] transition-colors">
              Contact Us
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default CategoryDiscovery;
