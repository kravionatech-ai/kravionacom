"use client";
import BannerPhoto from "@/components/Common/BannerPhoto";
import Link from "next/link";
import React from "react";

const ServicesBanner = () => {
  return (
    <section className="relative mt-[68px] xl:mt-20 w-full md:min-h-[clamp(20rem,42vh,32rem)] flex flex-col justify-center bg-surface overflow-hidden border-b border-gray-200/80">
      <BannerPhoto src="/images/office/services-strategy.webp" />

      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 py-9 sm:px-6 lg:px-8 md:py-14">
        <div className="md:max-w-[51%]">
          {/* Main Page Title */}
          <h1 className="text-3xl leading-[1.1] sm:text-4xl lg:text-5xl xl:text-6xl font-extrabold text-dark mb-4 tracking-tight">
            AI &amp; Software <span className="text-primary">Development Services</span>
          </h1>

          {/* Breadcrumbs (Home » Services) */}
          <div className="flex items-center gap-2 text-sm md:text-base font-medium text-brand-muted">
            <Link
              href="/"
              className="hover:text-primary transition-colors duration-300"
            >
              Home
            </Link>

            {/* Divider using Kraviona Terracotta color */}
            <span className="text-accent font-bold mx-1">»</span>

            <span className="text-dark font-semibold">Services</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ServicesBanner;
