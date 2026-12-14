process.env.NODE_ENV = "test";

import test from "node:test";
import assert from "node:assert/strict";
import app from "../src/apps/app.js";
import {
  getSearchIndex,
  getSearchSuggestions,
  intelligentSearch,
  invalidateSearchIndex,
} from "../src/services/search/search.service.js";
import { isRouteAllowedPublic, VERIFIED_STATIC_PAGES } from "../src/services/search/searchCatalog.js";
import {
  computeSemanticEmbedding,
  correctQueryTypos,
  cosineSimilarity,
  damerauLevenshtein,
  sanitizeSearchQuery,
} from "../src/services/search/searchVector.js";

const startServer = async (t) => {
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address();
  return `http://127.0.0.1:${port}`;
};

test("Exact keyword search returns exact match without fallback", async () => {
  invalidateSearchIndex();
  const res = await intelligentSearch("MERN Stack Development", { track: false, useAIRerank: false });
  assert.equal(res.fallbackUsed, false);
  assert.ok(res.exactMatchCount >= 1);
  assert.equal(res.results[0].url, "/services/mern-stack-development");
  assert.ok(res.sections.relevantServices.length >= 1);
});

test("Partial keyword search retrieves relevant services and hubs", async () => {
  const res = await intelligentSearch("nextjs", { track: false, useAIRerank: false });
  assert.ok(res.totalResults >= 1);
  assert.ok(res.results.some((r) => r.url === "/services/nextjs-development"));
});

test("Typo & fuzzy spelling correction resolves misspelled queries", async () => {
  assert.equal(damerauLevenshtein("websit", "website"), 1);
  const { vocab } = await getSearchIndex();
  const corrected = correctQueryTypos(["techncal", "websit"], vocab);
  assert.equal(corrected.didCorrect, true);

  const searchRes = await intelligentSearch("techncal seo", { track: false, useAIRerank: false });
  assert.ok(
    searchRes.results.some((r) => r.url === "/services/technical-seo"),
    "Misspelled 'techncal seo' should surface /services/technical-seo",
  );

  const webTypoRes = await intelligentSearch("websit devlopment", {
    track: false,
    useAIRerank: false,
  });
  assert.ok(
    webTypoRes.results.some((r) => r.url.includes("/services/web")),
    "Misspelled 'websit devlopment' should still surface web development services",
  );
});

test("Natural-language intent queries return grounded relevant services and pages", async () => {
  const queries = [
    {
      q: "I need a website for my business",
      expectUrls: ["/services/web-app-development", "/services/web-development", "/services/full-stack-development"],
    },
    {
      q: "I want to rank my website on Google",
      expectUrls: ["/services/technical-seo", "/services/branding-marketing", "/services/digital-marketing"],
    },
    {
      q: "AI automation for my company",
      expectUrls: ["/services/ai-automation", "/services/performance-ai", "/services/ai-chatbot-development"],
    },
    {
      q: "How can I improve my online visibility?",
      expectUrls: ["/services/branding-marketing", "/services/technical-seo", "/services/digital-marketing"],
    },
  ];

  for (const scenario of queries) {
    const res = await intelligentSearch(scenario.q, { track: false, useAIRerank: false });
    assert.ok(res.results.length >= 4, `Expected results for: ${scenario.q}`);
    const urls = res.results.map((r) => r.url);
    assert.ok(
      scenario.expectUrls.some((u) => urls.includes(u)),
      `Query "${scenario.q}" expected one of [${scenario.expectUrls.join(", ")}] in top results [${urls.join(", ")}]`,
    );
    assert.ok(res.sections.relevantServices.length >= 1);
  }
});

test("Semantic query 'How to make my business famous online' triggers helpful fallback without dead-end", async () => {
  const res = await intelligentSearch("How to make my business famous online", {
    track: false,
    useAIRerank: false,
  });
  assert.equal(res.fallbackUsed, true);
  assert.ok(res.fallbackMessage.includes("We couldn't find an exact match"));
  assert.ok(res.results.length >= 4);
  const topUrls = res.results.map((r) => r.url);
  assert.ok(
    topUrls.some((u) => u.includes("seo") || u.includes("marketing") || u.includes("branding")),
    "Expected SEO/Digital Marketing/Branding recommendations",
  );
  assert.equal(res.contactCta.url, "/contact");
});

test("Completely unrelated/zero-match query uses Level 6/7 fallback and never crashes or returns empty", async () => {
  const res = await intelligentSearch("zxqvplm987 purple quantum banana", {
    track: false,
    useAIRerank: false,
  });
  assert.equal(res.fallbackUsed, true);
  assert.ok(res.fallbackLevel >= 6);
  assert.ok(res.fallbackMessage.includes("We couldn't find an exact match"));
  assert.ok(res.results.length >= 4);
  assert.ok(res.results.some((r) => r.url === "/contact"), "Should include consultation fallback CTA");
});

test("Semantic vector embeddings cluster related meanings higher than unrelated ones", () => {
  const qVec = computeSemanticEmbedding("build web application for company");
  const webVec = computeSemanticEmbedding("Custom Web Application Development Next.js React Portal");
  const unrelatedVec = computeSemanticEmbedding("Amazon Seller Reconciliation Payout Accounting");
  assert.ok(cosineSimilarity(qVec, webVec) > cosineSimilarity(qVec, unrelatedVec));
});

test("AI provider failure falls back gracefully without breaking search", async (t) => {
  const prevKey = process.env.OPENAI_API_KEY;
  const prevBase = process.env.AI_BASE_URL;
  process.env.OPENAI_API_KEY = "sk-test-invalid";
  process.env.AI_BASE_URL = "http://127.0.0.1:1/v1";
  t.after(() => {
    if (prevKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = prevKey;
    if (prevBase === undefined) delete process.env.AI_BASE_URL;
    else process.env.AI_BASE_URL = prevBase;
  });

  const res = await intelligentSearch("AI automation workflows", {
    track: false,
    skipCache: true,
    useAIRerank: true,
  });
  assert.ok(res.results.length >= 1);
  assert.ok(res.results.some((r) => r.url === "/services/ai-automation"));
});

test("Public route validator strictly excludes admin, draft, private, and internal URLs", async () => {
  assert.equal(isRouteAllowedPublic("/admin/posts"), false);
  assert.equal(isRouteAllowedPublic("/api/search"), false);
  assert.equal(isRouteAllowedPublic("/dashboard/home"), false);
  assert.equal(isRouteAllowedPublic("/search?q=test"), false);
  assert.equal(isRouteAllowedPublic("/services/technical-seo"), true);

  // Override docs simulating attempted admin/private leak must be filtered out
  const idx = await getSearchIndex({
    overrideDocs: [
      {
        docId: "private:admin",
        sourceType: "page",
        contentGroup: "pages",
        title: "Secret Admin Panel",
        url: "/admin/settings",
      },
      ...VERIFIED_STATIC_PAGES.slice(0, 3),
    ],
  });
  assert.equal(idx.docs.some((d) => d.url.startsWith("/admin")), false);

  // Every indexed doc in default index has a valid public relative URL starting with '/'
  const liveIdx = await getSearchIndex();
  assert.ok(liveIdx.docs.length >= 25);
  for (const doc of liveIdx.docs) {
    assert.ok(isRouteAllowedPublic(doc.url), `Invalid indexed URL: ${doc.url}`);
    assert.ok(doc.title.length > 0);
  }
});

test("Query sanitization removes dangerous characters cleanly", () => {
  const sanitized = sanitizeSearchQuery("<script>alert('xss')</script> { $ne: 1 } website");
  assert.equal(sanitized.includes("<"), false);
  assert.equal(sanitized.includes(">"), false);
  assert.equal(sanitized.includes("$"), false);
  assert.ok(sanitized.includes("website"));
});

test("Smart suggestions return real grounded titles for 'AI'", async () => {
  const res = await getSearchSuggestions("AI", { limit: 6 });
  assert.ok(Array.isArray(res.suggestions));
  assert.ok(res.suggestions.length >= 2);
  assert.ok(res.suggestions.every((s) => isRouteAllowedPublic(s.url) && s.text.length > 0));
});

test("HTTP endpoints /api/search, /api/search/suggestions, /api/v1/search, /api/search/track and /api/search/health work end-to-end", async (t) => {
  const origin = await startServer(t);

  // 1. GET /api/search
  const searchRes = await fetch(`${origin}/api/search?q=website%20development`);
  assert.equal(searchRes.status, 200);
  const searchJson = await searchRes.json();
  assert.equal(searchJson.success, true);
  assert.equal(searchJson.query, "website development");
  assert.ok(Array.isArray(searchJson.results) && searchJson.results.length > 0);
  assert.ok(Array.isArray(searchJson.suggestions));
  assert.ok(Array.isArray(searchJson.relatedServices));
  assert.ok(Array.isArray(searchJson.relatedArticles));
  assert.equal(typeof searchJson.fallbackUsed, "boolean");
  assert.equal(typeof searchJson.totalResults, "number");

  // 2. GET /api/v1/search alias
  const v1Res = await fetch(`${origin}/api/v1/search?q=technical%20seo`);
  assert.equal(v1Res.status, 200);
  const v1Json = await v1Res.json();
  assert.ok(v1Json.results.some((r) => r.url === "/services/technical-seo"));

  // 3. GET /api/search/suggestions?q=web
  const sugRes = await fetch(`${origin}/api/search/suggestions?q=web`);
  assert.equal(sugRes.status, 200);
  const sugJson = await sugRes.json();
  assert.equal(sugJson.success, true);
  assert.ok(sugJson.suggestions.length >= 1);

  // 4. GET /api/search/health
  const healthRes = await fetch(`${origin}/api/search/health`);
  assert.equal(healthRes.status, 200);
  const healthJson = await healthRes.json();
  assert.equal(healthJson.status, "operational");
  assert.ok(healthJson.indexedDocuments >= 25);

  // 5. POST /api/search/track validation & success
  const badTrack = await fetch(`${origin}/api/search/track`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  assert.equal(badTrack.status, 400);

  const okTrack = await fetch(`${origin}/api/search/track`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      eventType: "click",
      query: "website development",
      clickedUrl: "/services/web-app-development",
      clickedTitle: "Web Application Development Services",
      clickedType: "service",
      clickedPosition: 1,
    }),
  });
  assert.equal(okTrack.status, 200);

  // 6. Admin analytics & sync require auth
  const unauthAnalytics = await fetch(`${origin}/api/v1/admin/search/analytics`);
  assert.equal(unauthAnalytics.status, 401);
});
