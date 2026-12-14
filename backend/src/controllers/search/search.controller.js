import mongoose from "mongoose";
import {
  getSearchAnalyticsSummary,
  getSearchIndex,
  getSearchSuggestions,
  intelligentSearch,
  recordSearchAnalytics,
  syncSearchIndex,
} from "../../services/search/search.service.js";
import {
  CONTACT_CONSULTATION_CTA,
  isRouteAllowedPublic,
} from "../../services/search/searchCatalog.js";
import {
  getAIProviderConfig,
  normalizeQuery,
  sanitizeSearchQuery,
} from "../../services/search/searchVector.js";

/**
 * GET /api/search?q=website%20development
 * GET /api/v1/search?q=website%20development
 */
export const searchContent = async (req, res) => {
  const rawQuery = typeof req.query.q === "string" ? req.query.q : "";
  const sanitized = sanitizeSearchQuery(rawQuery);
  const page = Math.max(1, Number.parseInt(String(req.query.page || "1"), 10) || 1);
  const limit = Math.min(30, Math.max(1, Number.parseInt(String(req.query.limit || "12"), 10) || 12));
  const type = typeof req.query.type === "string" ? normalizeQuery(req.query.type) : "";

  try {
    const data = await intelligentSearch(sanitized, { page, limit, type });
    res.set("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
    return res.status(200).json({
      success: true,
      ...data,
    });
  } catch (error) {
    console.error("[searchContent] degraded fallback triggered:", error?.message || error);
    // Graceful emergency fallback so search never crashes with a 500 dead-end
    return res.status(200).json({
      success: true,
      query: sanitized,
      correctedQuery: null,
      typoCorrections: {},
      intent: "general",
      intentLabel: "Recommended Kraviona Resources",
      results: [
        {
          id: "fallback:services",
          title: "All Kraviona Services — Web, AI, SaaS & SEO",
          description:
            "Explore Kraviona's web development, AI automation, SaaS engineering, and technical SEO capabilities.",
          snippet:
            "Explore Kraviona's web development, AI automation, SaaS engineering, and technical SEO capabilities.",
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
          id: "fallback:contact",
          title: CONTACT_CONSULTATION_CTA.title,
          description: CONTACT_CONSULTATION_CTA.description,
          snippet: CONTACT_CONSULTATION_CTA.description,
          contentType: "page",
          contentGroup: "pages",
          category: "Contact",
          url: CONTACT_CONSULTATION_CTA.url,
          thumbnail: "/og-image.jpg",
          matchedTerms: [],
          matchLevel: 7,
          matchType: "contact_cta",
          score: 1,
        },
      ],
      sections: { bestMatches: [], relevantServices: [], relatedArticles: [], caseStudies: [], recommendedResources: [] },
      suggestions: [],
      relatedServices: [],
      relatedArticles: [],
      contactCta: CONTACT_CONSULTATION_CTA,
      fallbackUsed: true,
      fallbackLevel: 7,
      fallbackMessage:
        "We couldn't find an exact match right now, but you can explore our core services or book a free 30-minute consultation.",
      totalResults: 2,
      exactMatchCount: 0,
      page: 1,
      limit,
      totalPages: 1,
      hasMore: false,
      degraded: true,
    });
  }
};

/**
 * GET /api/search/suggestions?q=web
 * GET /api/v1/search/suggestions?q=web
 */
export const getSuggestionsEndpoint = async (req, res) => {
  const rawQuery = typeof req.query.q === "string" ? req.query.q : "";
  const sanitized = sanitizeSearchQuery(rawQuery);
  const limit = Math.min(12, Math.max(1, Number.parseInt(String(req.query.limit || "8"), 10) || 8));

  try {
    const data = await getSearchSuggestions(sanitized, { limit });
    res.set("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
    return res.status(200).json({
      success: true,
      ...data,
    });
  } catch (error) {
    console.warn("[getSuggestionsEndpoint] fallback:", error?.message || error);
    return res.status(200).json({
      success: true,
      query: sanitized,
      suggestions: [],
      suggestedSearches: ["Website Development", "Technical SEO", "AI Automation", "Contact Kraviona"],
    });
  }
};

/**
 * POST /api/search/track
 * Privacy-safe analytics event (clicks and helpfulness signals — zero PII).
 */
export const trackSearchEvent = async (req, res) => {
  try {
    const {
      eventType = "click",
      query = "",
      intent = "general",
      clickedUrl = "",
      clickedTitle = "",
      clickedType = "",
      clickedPosition = 0,
      fallbackUsed = false,
      fallbackLevel = 0,
      totalResults = 0,
    } = req.body || {};

    const cleanQuery = sanitizeSearchQuery(query);
    if (!cleanQuery) {
      return res.status(400).json({ success: false, message: "Query is required" });
    }

    const safeEventType = ["click", "no_useful_result"].includes(eventType) ? eventType : "click";
    const safeUrl = clickedUrl && isRouteAllowedPublic(clickedUrl) ? String(clickedUrl).slice(0, 300) : "";

    await recordSearchAnalytics({
      eventType: safeEventType,
      query: cleanQuery,
      intent: String(intent || "general").slice(0, 80),
      totalResults: Number(totalResults) || 0,
      zeroExactMatch: Boolean(fallbackUsed),
      fallbackUsed: Boolean(fallbackUsed),
      fallbackLevel: Number(fallbackLevel) || 0,
      noUsefulResult: safeEventType === "no_useful_result",
      clickedUrl: safeUrl,
      clickedTitle: sanitizeSearchQuery(clickedTitle).slice(0, 240),
      clickedType: sanitizeSearchQuery(clickedType).slice(0, 60),
      clickedPosition: Math.max(0, Number(clickedPosition) || 0),
    });

    return res.status(200).json({ success: true });
  } catch (error) {
    console.warn("[trackSearchEvent] non-fatal:", error?.message || error);
    return res.status(200).json({ success: true });
  }
};

/**
 * GET /api/search/health
 */
export const getSearchHealth = async (_req, res) => {
  try {
    const { docs, vocab } = await getSearchIndex();
    const aiCfg = getAIProviderConfig();
    return res.status(200).json({
      success: true,
      status: "operational",
      indexedDocuments: docs.length,
      vocabularySize: vocab.size,
      databaseConnected: mongoose.connection?.readyState === 1,
      aiMode: aiCfg.hasExternalApi
        ? "hybrid-openai"
        : aiCfg.hasLocalOllama
          ? "hybrid-ollama"
          : "hybrid-local-semantic",
    });
  } catch (error) {
    return res.status(200).json({
      success: false,
      status: "degraded",
      message: error?.message || "Health check degraded",
    });
  }
};

/**
 * POST /api/v1/admin/search/sync
 */
export const syncSearchIndexEndpoint = async (_req, res) => {
  try {
    const stats = await syncSearchIndex();
    return res.status(200).json({
      success: true,
      message: "Search index rebuilt and synchronized with database.",
      ...stats,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error?.message || "Failed to sync search index",
    });
  }
};

/**
 * GET /api/v1/admin/search/analytics
 */
export const getAdminSearchAnalytics = async (req, res) => {
  try {
    const days = Math.min(365, Math.max(1, Number.parseInt(String(req.query.days || "30"), 10) || 30));
    const summary = await getSearchAnalyticsSummary(days);
    return res.status(200).json({
      success: true,
      days,
      ...summary,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error?.message || "Failed to retrieve search analytics",
    });
  }
};
