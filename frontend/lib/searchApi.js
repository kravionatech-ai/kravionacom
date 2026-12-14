/**
 * searchApi.js
 * Client utilities for Kraviona Intelligent Search:
 * - Debounced API requests via Next.js /api/search routes (never exposes backend keys)
 * - Recent search history persistence (privacy-safe localStorage)
 * - XSS-safe highlight segment splitter
 * - Content-type display labels & subtle styling tokens
 */

const RECENT_STORAGE_KEY = "kraviona_recent_searches_v1";
const MAX_RECENT = 6;

export const CONTENT_TYPE_LABELS = {
  service: "Service",
  "service-hub": "Service Hub",
  article: "Article",
  news: "Tech News",
  "case-study": "Case Study",
  solution: "Solution",
  page: "Page",
  category: "Topic Hub",
  faq: "FAQ",
  career: "Careers",
  team: "Team",
  resource: "Resource",
};

export function getContentTypeLabel(type = "") {
  return CONTENT_TYPE_LABELS[type] || "Resource";
}

export async function fetchSearchResults({ q = "", page = 1, limit = 12, type = "", signal } = {}) {
  const params = new URLSearchParams();
  if (q.trim()) params.set("q", q.trim());
  params.set("page", String(page));
  params.set("limit", String(limit));
  if (type && type !== "all") params.set("type", type);

  const res = await fetch(`/api/search?${params.toString()}`, {
    method: "GET",
    headers: { Accept: "application/json" },
    signal,
  });
  if (!res.ok) {
    throw new Error(`Search request failed (${res.status})`);
  }
  return res.json();
}

export async function fetchSearchSuggestions({ q = "", limit = 7, signal } = {}) {
  const params = new URLSearchParams();
  if (q.trim()) params.set("q", q.trim());
  params.set("limit", String(limit));

  const res = await fetch(`/api/search/suggestions?${params.toString()}`, {
    method: "GET",
    headers: { Accept: "application/json" },
    signal,
  });
  if (!res.ok) {
    throw new Error(`Suggestions request failed (${res.status})`);
  }
  return res.json();
}

export function trackSearchInteraction(payload = {}) {
  if (typeof window === "undefined" || !payload?.query) return;
  try {
    fetch("/api/search/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Analytics must never interrupt navigation
  }
}

export function getRecentSearches() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string" && x.trim()) : [];
  } catch {
    return [];
  }
}

export function saveRecentSearch(query = "") {
  if (typeof window === "undefined") return [];
  const clean = String(query || "").trim().slice(0, 120);
  if (!clean || clean.length < 2) return getRecentSearches();
  try {
    const existing = getRecentSearches().filter(
      (item) => item.toLowerCase() !== clean.toLowerCase(),
    );
    const updated = [clean, ...existing].slice(0, MAX_RECENT);
    window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}

export function clearRecentSearches() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(RECENT_STORAGE_KEY);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

/**
 * Splits text into safe highlighted and plain segments without dangerouslySetInnerHTML.
 */
export function splitHighlightSegments(text = "", terms = []) {
  const str = String(text || "");
  if (!str) return [];
  const cleanTerms = Array.from(
    new Set(
      (terms || [])
        .map((t) => String(t || "").trim())
        .filter((t) => t.length >= 2),
    ),
  )
    .sort((a, b) => b.length - a.length)
    .slice(0, 8);

  if (!cleanTerms.length) {
    return [{ text: str, match: false }];
  }

  const escaped = cleanTerms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = str.split(regex);
  const lowerSet = new Set(cleanTerms.map((t) => t.toLowerCase()));

  return parts
    .filter(Boolean)
    .map((part) => ({
      text: part,
      match: lowerSet.has(part.toLowerCase()),
    }));
}
