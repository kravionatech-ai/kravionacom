import { publicProject } from "@/lib/publicProject.mjs";
import React from "react";
import GalleryPage from "@/components/Gallery/GalleryPage";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema, webPageSchema } from "@/lib/schema";
import { defaultRobots } from "@/app/seoConfig.js";
import { API_URL } from "@/utils/api";

export const revalidate = 300;

export const metadata = {
  title: {
    absolute: "Software Development Case Studies | Kraviona",
  },
  description:
    "Explore Kraviona software development case studies covering architecture choices, engineering deliverables, and production web platforms built to scale.",
  authors: [{ name: "Kraviona Tech", url: "https://www.kraviona.com" }],
  creator: "Kraviona Tech Solutions",
  alternates: { canonical: "https://www.kraviona.com/case-studies" },
  openGraph: {
    title: "Software Development Case Studies | Kraviona",
    description:
      "Explore Kraviona software development case studies covering architecture choices, engineering deliverables, and production web platforms built to scale.",
    url: "https://www.kraviona.com/case-studies",
    siteName: "Kraviona Tech Solutions",
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: "/images/studio/portfolio.webp",
        width: 1600,
        height: 840,
        alt: "Kraviona Case Studies",
        type: "image/jpeg",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@KravionaTech",
    creator: "@KravionaTech",
    title: "Software Development Case Studies | Kraviona",
    description:
      "Explore Kraviona software development case studies covering architecture choices, engineering deliverables, and production web platforms built to scale.",
    images: ["/images/studio/portfolio.webp"],
  },
  robots: defaultRobots,
};

async function getPublicProjects() {
  try {
    const response = await fetch(`${API_URL}/projects`, {
      next: { revalidate, tags: ["projects"] },
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return [];

    const payload = await response.json();
    return Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload)
        ? payload
        : [];
  } catch {
    return [];
  }
}

export default async function CaseStudiesPage() {
  const projects = (await getPublicProjects()).map(publicProject);

  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", url: "https://www.kraviona.com" },
          { name: "Case Studies", url: "https://www.kraviona.com/case-studies" },
        ])}
      />
      <JsonLd
        data={webPageSchema({
          name: "Software Development Case Studies | Kraviona",
          url: "https://www.kraviona.com/case-studies",
          description:
    "Explore project requirements, design decisions and the features delivered for a community directory.",
        })}
      />
      <GalleryPage initialProjects={projects} variant="case-studies" />
    </>
  );
}
