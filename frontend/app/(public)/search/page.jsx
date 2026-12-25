import React from "react";
import SearchResultsClient from "@/components/Search/SearchResultsClient";
import { API_URL } from "@/utils/api";
import { SITE_URL } from "@/app/seoConfig";

export const dynamic = "force-dynamic";

// Strictly prevent query-parameter search URLs from creating SEO index bloat
export const metadata = {
  title: {
    absolute: "Search Kraviona Guides, Services & Case Studies",
  },
  description:
    "Search Kraviona software engineering services, AI automation solutions, SaaS architectures, case studies, and technical SEO guides.",
  alternates: {
    canonical: `${SITE_URL}/search`,
  },
  robots: {
    index: false,
    follow: true,
    googleBot: {
      index: false,
      follow: true,
    },
  },
};

async function fetchInitialSearchServer(query = "", type = "all", page = 1) {
  const upstream = new URL(`${API_URL}/search`);
  if (query.trim()) upstream.searchParams.set("q", query.trim());
  upstream.searchParams.set("page", String(page));
  upstream.searchParams.set("limit", "12");
  if (type && type !== "all") upstream.searchParams.set("type", type);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(upstream.toString(), {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export default async function SearchPage({ searchParams }) {
  const resolvedParams = (await searchParams) || {};
  const q = typeof resolvedParams.q === "string" ? resolvedParams.q.trim().slice(0, 180) : "";
  const type = typeof resolvedParams.type === "string" ? resolvedParams.type.trim() : "all";
  const page = Math.max(1, Number.parseInt(String(resolvedParams.page || "1"), 10) || 1);

  const initialData = await fetchInitialSearchServer(q, type, page);

  return (
    <SearchResultsClient
      initialQuery={q}
      initialType={type || "all"}
      initialData={initialData}
    />
  );
}
