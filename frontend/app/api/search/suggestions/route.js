import { NextResponse } from "next/server";
import { API_URL } from "@/utils/api";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().slice(0, 120);
  const limit = Math.min(12, Math.max(1, Number.parseInt(searchParams.get("limit") || "8", 10) || 8));

  const upstream = new URL(`${API_URL}/search/suggestions`);
  if (q) upstream.searchParams.set("q", q);
  upstream.searchParams.set("limit", String(limit));

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);

  try {
    const response = await fetch(upstream.toString(), {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`Upstream suggestions returned ${response.status}`);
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
        suggestions: [],
        suggestedSearches: [
          "Website Development",
          "Technical SEO & GEO",
          "AI Automation & Agents",
          "AI Chatbot & RAG",
          "SaaS & Backend Architecture",
          "Pricing & Free Consultation",
        ],
      },
      { status: 200 },
    );
  } finally {
    clearTimeout(timeout);
  }
}
