import { NextResponse } from "next/server";
import { API_URL } from "@/utils/api";

export const dynamic = "force-dynamic";

const FALLBACK_CONTACT_CTA = {
  title: "Book a Free 30-Minute Consultation with Kraviona",
  description:
    "Tell our engineering and growth team what you are trying to build or improve. Get practical scope, architecture, and SEO/AI guidance directly from Kraviona Tech Solutions.",
  url: "/contact",
  actionLabel: "Book Free Consultation",
  email: "contact@kraviona.com",
  phone: "+91 96085 53167",
};

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().slice(0, 180);
  const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
  const limit = Math.min(30, Math.max(1, Number.parseInt(searchParams.get("limit") || "12", 10) || 12));
  const type = (searchParams.get("type") || "").trim().slice(0, 40);

  const upstream = new URL(`${API_URL}/search`);
  if (q) upstream.searchParams.set("q", q);
  upstream.searchParams.set("page", String(page));
  upstream.searchParams.set("limit", String(limit));
  if (type) upstream.searchParams.set("type", type);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(upstream.toString(), {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Upstream search returned ${response.status}`);
    }

    const payload = await response.json();
    return NextResponse.json(payload, {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
      },
    });
  } catch {
    return NextResponse.json(
      {
        success: true,
        query: q,
        correctedQuery: null,
        typoCorrections: {},
        intent: "general",
        intentLabel: "Recommended Kraviona Pages",
        results: [
          {
            id: "proxy-fallback:services",
            title: "All Kraviona Services — Web, AI, SaaS & SEO",
            description:
              "Explore custom web development, AI automation, SaaS architectures, and technical SEO services.",
            snippet:
              "Explore custom web development, AI automation, SaaS architectures, and technical SEO services.",
            contentType: "page",
            contentGroup: "services",
            category: "Services Hub",
            url: "/services",
            thumbnail: "/og-image.jpg",
            matchedTerms: [],
            matchLevel: 6,
            matchType: "recommended",
            score: 1,
          },
          {
            id: "proxy-fallback:contact",
            title: FALLBACK_CONTACT_CTA.title,
            description: FALLBACK_CONTACT_CTA.description,
            snippet: FALLBACK_CONTACT_CTA.description,
            contentType: "page",
            contentGroup: "pages",
            category: "Contact",
            url: "/contact",
            thumbnail: "/og-image.jpg",
            matchedTerms: [],
            matchLevel: 7,
            matchType: "contact_cta",
            score: 1,
          },
        ],
        sections: {
          bestMatches: [],
          relevantServices: [],
          relatedArticles: [],
          caseStudies: [],
          recommendedResources: [],
        },
        suggestions: [],
        relatedServices: [],
        relatedArticles: [],
        contactCta: FALLBACK_CONTACT_CTA,
        fallbackUsed: true,
        fallbackLevel: 7,
        fallbackMessage:
          "We couldn't find an exact match, but these resources may help you.",
        totalResults: 2,
        exactMatchCount: 0,
        page: 1,
        limit,
        totalPages: 1,
        hasMore: false,
      },
      { status: 200 },
    );
  } finally {
    clearTimeout(timeout);
  }
}
