/**
 * search.service.js
 * Enterprise Hybrid AI Search Engine & 7-Level Smart Fallback Orchestrator for Kraviona.
 *
 * Combines:
 *  - Level 1: Exact keyword & phrase matching
 *  - Level 2: Partial, stemmed & Damerau-Levenshtein fuzzy typo matching
 *  - Level 3: Semantic similarity (128-dim concept/trigram vector + optional OpenAI embeddings)
 *  - Level 4: AI intent detection & optional LLM candidate reranking
 *  - Level 5: Related blog articles, case studies, categories & resources
 *  - Level 6: Popular Kraviona services & core company pages
 *  - Level 7: Direct consultation / contact CTA (/contact) — never a dead end
 */

import mongoose from "mongoose";
import slugify from "slugify";
import { Service } from "../../models/services/service.model.js";
import { PostModel } from "../../models/blog/post.model.js";
import { Page } from "../../models/pages/page.model.js";
import { Project } from "../../models/portfolio/project.model.js";
import { CategoryModel } from "../../models/blog/category.model.js";
import { CareerModel } from "../../models/Careers/career.model.js";
import { TeamMemberModel } from "../../models/team/team.model.js";
import { SearchDocument } from "../../models/search/searchDocument.model.js";
import { SearchAnalytics } from "../../models/search/searchAnalytics.model.js";
import { publicProjects, publicServices } from "../../data/publicCatalog.js";
import {
  CONTACT_CONSULTATION_CTA,
  CURATED_SUGGESTIONS,
  VERIFIED_STATIC_PAGES,
  isRouteAllowedPublic,
  resolveCmsPageUrl,
  resolveSafePathname,
} from "./searchCatalog.js";
import {
  computeSemanticEmbedding,
  correctQueryTypos,
  cosineSimilarity,
  detectQueryIntent,
  expandTokensWithSynonyms,
  normalizeQuery,
  rerankCandidatesWithAI,
  sanitizeSearchQuery,
  stemToken,
  stripHtml,
  tokenize,
} from "./searchVector.js";

const INDEX_TTL_MS = 5 * 60 * 1000;
const QUERY_CACHE_TTL_MS = 60 * 1000;
const MAX_QUERY_CACHE_SIZE = 200;

let indexCache = {
  docs: null,
  vocab: new Set(),
  builtAt: 0,
  promise: null,
};

const queryCache = new Map();

export function invalidateSearchIndex() {
  indexCache.docs = null;
  indexCache.vocab = new Set();
  indexCache.builtAt = 0;
  indexCache.promise = null;
  queryCache.clear();
}

function isDbConnected() {
  return mongoose.connection?.readyState === 1;
}

function makeSlug(val = "") {
  return slugify(String(val || ""), { lower: true, strict: true });
}

function addDaysSafe(date, fallbackNow) {
  if (!date) return fallbackNow;
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? fallbackNow : parsed;
}

function normalizeDocRecord(raw = {}) {
  const title = stripHtml(raw.title || "").slice(0, 260);
  const description = stripHtml(raw.description || "").slice(0, 600);
  const body = stripHtml(raw.body || "").slice(0, 7500);
  const faqs = Array.isArray(raw.faqs)
    ? raw.faqs
        .map((f) => ({
          question: stripHtml(f?.question || "").slice(0, 280),
          answer: stripHtml(f?.answer || "").slice(0, 900),
        }))
        .filter((f) => f.question || f.answer)
    : [];
  const faqsText = faqs.map((f) => `${f.question} ${f.answer}`).join(" ").slice(0, 4000);
  const keywords = Array.from(
    new Set((raw.keywords || []).map((k) => stripHtml(k)).filter(Boolean)),
  ).slice(0, 25);
  const synonyms = Array.from(
    new Set((raw.synonyms || []).map((s) => stripHtml(s)).filter(Boolean)),
  ).slice(0, 20);

  const combinedText = [
    title,
    raw.category || "",
    keywords.join(" "),
    synonyms.join(" "),
    description,
    faqsText,
    body,
  ]
    .filter(Boolean)
    .join(" ");

  const embedding =
    Array.isArray(raw.embedding) && raw.embedding.length === 128
      ? raw.embedding
      : computeSemanticEmbedding(combinedText);

  const titleLower = normalizeQuery(title);
  const keywordsLower = normalizeQuery(`${keywords.join(" ")} ${synonyms.join(" ")}`);
  const categoryLower = normalizeQuery(raw.category || "");
  const descriptionLower = normalizeQuery(description);
  const bodyLower = normalizeQuery(`${faqsText} ${body}`);
  const tokenSet = new Set([
    ...tokenize(titleLower, { removeStopwords: false }),
    ...tokenize(keywordsLower, { removeStopwords: false }),
    ...tokenize(categoryLower, { removeStopwords: false }),
    ...tokenize(descriptionLower, { removeStopwords: true }),
    ...tokenize(bodyLower, { removeStopwords: true }),
  ]);

  return {
    docId: raw.docId,
    sourceType: raw.sourceType || "page",
    contentGroup: raw.contentGroup || "pages",
    title,
    description,
    snippetBody: stripHtml(raw.snippetBody || `${description} ${faqsText} ${body}`).slice(0, 1200),
    body,
    category: stripHtml(raw.category || "General"),
    url: raw.url,
    thumbnail: raw.thumbnail || "",
    keywords,
    synonyms,
    faqs,
    faqsText,
    embedding,
    popularityScore: Number(raw.popularityScore ?? 50),
    isPublished: true,
    isPublic: true,
    publishedAt: addDaysSafe(raw.publishedAt, new Date()),
    _searchMeta: {
      titleLower,
      keywordsLower,
      categoryLower,
      descriptionLower,
      bodyLower,
      tokenSet,
      stemmedSet: new Set(Array.from(tokenSet).map(stemToken)),
    },
  };
}

function serviceToDoc(service = {}) {
  const slug = service.slug || makeSlug(service.title);
  if (!slug) return null;
  const faqs = Array.isArray(service.faqs) ? service.faqs : [];
  const deliverables = Array.isArray(service.deliverables) ? service.deliverables : [];
  const idealFor = Array.isArray(service.idealFor) ? service.idealFor : [];
  const techStack = Array.isArray(service.techStack) ? service.techStack : [];
  const features = Array.isArray(service.features) ? service.features : [];
  const processText = Array.isArray(service.process)
    ? service.process.map((p) => (typeof p === "string" ? p : `${p.title || ""} ${p.description || ""}`)).join(" ")
    : "";
  const outcomesText = Array.isArray(service.outcomes)
    ? service.outcomes.map((o) => (typeof o === "string" ? o : `${o.title || ""} ${o.description || ""}`)).join(" ")
    : "";

  const keywords = [
    ...(service.seo?.keywords || []),
    ...(service.seo?.secondaryKeywords || []),
    service.seo?.primaryKeyword,
    service.category,
    ...techStack,
  ].filter(Boolean);

  return normalizeDocRecord({
    docId: `service:${slug}`,
    sourceType: "service",
    contentGroup: "services",
    title: service.seo?.h1 || service.title,
    description: service.seo?.metaDescription || service.description || service.intro,
    body: [
      service.intro,
      service.description,
      features.join(" "),
      deliverables.join(" "),
      idealFor.join(" "),
      outcomesText,
      processText,
      techStack.join(" "),
    ]
      .filter(Boolean)
      .join(" "),
    category: service.category || "Services",
    url: `/services/${slug}`,
    thumbnail: service.seo?.ogImage || "/og-image.jpg",
    keywords,
    faqs,
    popularityScore: service.isFeatured ? 94 : 84,
    publishedAt: service.updatedAt || service.createdAt,
  });
}

function pageToDoc(page = {}) {
  const url = resolveCmsPageUrl(page);
  if (!url || !isRouteAllowedPublic(url)) return null;
  const sectionText = Array.isArray(page.sections)
    ? page.sections
        .filter((s) => s && s.isVisible !== false)
        .map((s) => {
          const items = Array.isArray(s.items)
            ? s.items.map((i) => `${i?.title || ""} ${i?.description || ""}`).join(" ")
            : "";
          return `${s.title || ""} ${s.subtitle || ""} ${s.directAnswer || ""} ${s.content || ""} ${items}`;
        })
        .join(" ")
    : "";
  const faqs = Array.isArray(page.faqs) && page.faqs.length ? page.faqs : page.seo?.faqSchema || [];
  const keywords = [
    page.seo?.primaryKeyword,
    ...(page.seo?.secondaryKeywords || []),
    page.keywords?.primary,
    ...(page.keywords?.secondary || []),
  ].filter(Boolean);

  return normalizeDocRecord({
    docId: `cms-page:${page.slug || url}`,
    sourceType: url.startsWith("/services/") && page.pageType === "service-hub" ? "service-hub" : "page",
    contentGroup: url.startsWith("/services") ? "services" : "pages",
    title: page.seo?.h1 || page.hero?.title || page.title || page.seo?.metaTitle,
    description: page.seo?.metaDescription || page.hero?.description || "",
    body: `${page.hero?.subtitle || ""} ${page.hero?.description || ""} ${sectionText}`,
    category: page.pageType === "legal" ? "Legal" : "Company",
    url,
    thumbnail: page.seo?.ogImage || page.hero?.bannerImage || "/og-image.jpg",
    keywords,
    faqs,
    popularityScore: url === "/" ? 96 : url === "/contact" ? 93 : 82,
    publishedAt: page.updatedAt || page.createdAt,
  });
}

function postToDoc(post = {}) {
  if (!post?.slug) return null;
  const categorySlug = post.category?.slug || (post.contentType === "news" ? "news" : "blog");
  const url = `/${categorySlug}/${post.slug}`;
  if (!isRouteAllowedPublic(url)) return null;

  const keywords = [
    ...(post.keywords || []),
    ...(post.focusKeywords || []),
    ...(post.semanticKeywords || []),
    ...(post.tags || []),
    post.primaryTopicCluster,
  ].filter(Boolean);

  return normalizeDocRecord({
    docId: `post:${post.slug}`,
    sourceType: post.contentType === "news" ? "news" : "article",
    contentGroup: "articles",
    title: post.title,
    description: post.metaDescription || post.excerpt || post.quickAnswer,
    body: [
      post.excerpt,
      post.quickAnswer,
      ...(post.keyTakeaways || []),
      post.content,
    ]
      .filter(Boolean)
      .join(" "),
    category: post.category?.name || (post.contentType === "news" ? "Tech News" : "Engineering Blog"),
    url,
    thumbnail: post.featuredImage?.url || post.ogImage || "/og-image.jpg",
    keywords,
    faqs: post.faqSchema || [],
    popularityScore: Math.min(92, 68 + Math.round((post.views || 0) / 50)),
    publishedAt: post.publishedAt || post.createdAt,
  });
}

function projectToDoc(project = {}, isFallback = false) {
  const slug = project.slug || makeSlug(project.title);
  if (!slug) return null;
  return normalizeDocRecord({
    docId: `case-study:${slug}`,
    sourceType: "case-study",
    contentGroup: "case-studies",
    title: project.title,
    description: project.description,
    body: [
      project.overview,
      project.challenge,
      project.solution,
      ...(project.results || []),
      ...(project.techStack || []),
      project.content,
    ]
      .filter(Boolean)
      .join(" "),
    category: project.category || "Case Studies",
    url: isFallback ? "/case-studies" : `/case-studies/${slug}`,
    thumbnail: project.image || "/images/office/case-study-product.webp",
    keywords: [project.category, ...(project.techStack || []), "case study", "portfolio"].filter(Boolean),
    popularityScore: project.isFeatured ? 87 : 78,
    publishedAt: project.updatedAt || project.createdAt,
  });
}

function categoryToDoc(cat = {}) {
  if (!cat?.slug) return null;
  const url = `/category/${cat.slug}`;
  return normalizeDocRecord({
    docId: `category:${cat.slug}`,
    sourceType: "category",
    contentGroup: "resources",
    title: `${cat.name} — Topic Hub & Guides`,
    description: cat.metaDescription || cat.description || `Explore ${cat.name} guides and tutorials on Kraviona.`,
    body: `${cat.name} ${cat.description || ""} ${(cat.metaKeywords || []).join(" ")}`,
    category: "Categories",
    url,
    thumbnail: cat.image || cat.ogImage || "",
    keywords: [cat.name, ...(cat.metaKeywords || []), "category", "guides"].filter(Boolean),
    popularityScore: Math.min(82, 65 + (cat.postCount || 0)),
    publishedAt: cat.updatedAt || cat.createdAt,
  });
}

function careerToDoc(job = {}) {
  if (!job?.slug) return null;
  return normalizeDocRecord({
    docId: `career:${job.slug}`,
    sourceType: "career",
    contentGroup: "resources",
    title: `${job.title} — Career Opening at Kraviona`,
    description: job.summary || job.description || `${job.department || "Engineering"} role at Kraviona`,
    body: [
      job.description,
      job.department,
      job.employmentType,
      job.workplaceType,
      ...(job.skills || []),
      ...(job.responsibilities || []),
    ]
      .filter(Boolean)
      .join(" "),
    category: `Careers · ${job.department || "Team"}`,
    url: `/careers/${job.slug}`,
    thumbnail: "",
    keywords: [job.title, job.department, "careers", "jobs", "hiring", ...(job.skills || [])].filter(Boolean),
    popularityScore: job.isFeatured ? 76 : 66,
    publishedAt: job.publishedAt || job.createdAt,
  });
}

function teamToDoc(member = {}) {
  if (!member?.name) return null;
  return normalizeDocRecord({
    docId: `team:${member.slug || makeSlug(member.name)}`,
    sourceType: "team",
    contentGroup: "resources",
    title: `${member.name} — ${member.designation || "Team Member"}`,
    description: member.bio || `${member.name} (${member.designation || "Engineer"}) at Kraviona Tech Solutions.`,
    body: `${member.department || ""} ${(member.skills || []).join(" ")} ${member.bio || ""}`,
    category: "Team",
    url: "/team",
    thumbnail: member.avatar || "/amar.jpeg",
    keywords: [member.name, member.designation, member.department, ...(member.skills || []), "team"].filter(Boolean),
    popularityScore: member.isFeatured ? 75 : 62,
    publishedAt: member.updatedAt || member.createdAt,
  });
}

function buildVocabFromDocs(docs = []) {
  const vocab = new Set();
  for (const doc of docs) {
    for (const token of doc._searchMeta?.tokenSet || []) {
      if (token.length >= 3 && /^[a-z0-9-]+$/i.test(token)) {
        vocab.add(token);
      }
    }
  }
  return vocab;
}

async function loadFromMongoDb() {
  const now = new Date();
  const docsMap = new Map();
  const excludedUrls = new Set();

  // Start with verified static pages & default services catalog (DB records override cleanly)
  for (const staticPage of VERIFIED_STATIC_PAGES) {
    const normalized = normalizeDocRecord(staticPage);
    docsMap.set(normalized.url, normalized);
  }
  for (const svc of publicServices) {
    const doc = serviceToDoc(svc);
    if (doc) docsMap.set(doc.url, doc);
  }
  for (const proj of publicProjects) {
    const doc = projectToDoc(proj, true);
    if (doc) docsMap.set(`fallback:${doc.docId}`, doc);
  }

  if (!isDbConnected()) {
    return Array.from(docsMap.values());
  }

  const [
    allServices,
    allPages,
    publishedPosts,
    allProjects,
    activeCategories,
    openCareers,
    activeTeam,
  ] = await Promise.all([
    Service.find({}).lean().catch(() => []),
    Page.find({}).lean().catch(() => []),
    PostModel.find({
      status: "published",
      isNoIndex: { $ne: true },
      $or: [
        { publishedAt: { $lte: now } },
        { publishedAt: null },
        { publishedAt: { $exists: false } },
      ],
    })
      .select(
        "title slug contentType excerpt quickAnswer keyTakeaways content keywords focusKeywords semanticKeywords tags primaryTopicCluster category featuredImage ogImage metaDescription faqSchema views publishedAt createdAt",
      )
      .lean()
      .catch(() => []),
    Project.find({}).lean().catch(() => []),
    CategoryModel.find({ status: "active" }).lean().catch(() => []),
    CareerModel.find({
      status: "published",
      isDeleted: { $ne: true },
      $or: [
        { "application.deadline": null },
        { "application.deadline": { $exists: false } },
        { "application.deadline": { $gte: now } },
      ],
    })
      .lean()
      .catch(() => []),
    TeamMemberModel.find({ status: "active" }).lean().catch(() => []),
  ]);

  // Apply DB Services cleanly & ensure intentionally inactive/draft/noIndex services are hidden
  for (const svc of allServices) {
    const url = svc.slug ? `/services/${svc.slug}` : "";
    const blocked =
      svc.isActive === false ||
      (svc.status && svc.status !== "published") ||
      svc.seo?.noIndex === true ||
      /noindex/i.test(svc.seo?.robotsMeta || "");
    if (blocked) {
      if (url) {
        excludedUrls.add(url);
        docsMap.delete(url);
      }
      continue;
    }
    const doc = serviceToDoc(svc);
    if (doc && !excludedUrls.has(doc.url)) docsMap.set(doc.url, doc);
  }

  // Apply DB Pages cleanly & respect draft/noIndex exclusions
  for (const page of allPages) {
    const url = resolveCmsPageUrl(page);
    const blocked =
      page.status !== "published" ||
      page.seo?.noIndex === true ||
      /noindex/i.test(page.seo?.robotsMeta || "");
    if (blocked) {
      if (url) {
        excludedUrls.add(url);
        docsMap.delete(url);
      }
      continue;
    }
    const doc = pageToDoc(page);
    if (doc && !excludedUrls.has(doc.url)) {
      docsMap.set(doc.url, doc);
    }
  }

  for (const post of publishedPosts) {
    const doc = postToDoc(post);
    if (doc && !excludedUrls.has(doc.url)) {
      docsMap.set(doc.url, doc);
    }
  }

  if (allProjects.length > 0) {
    // Remove fallback dummy projects if real DB projects exist
    for (const key of Array.from(docsMap.keys())) {
      if (key.startsWith("fallback:")) docsMap.delete(key);
    }
    for (const project of allProjects) {
      if (project.isActive === false) continue;
      const doc = projectToDoc(project, false);
      if (doc) docsMap.set(doc.url, doc);
    }
  }

  for (const cat of activeCategories) {
    const doc = categoryToDoc(cat);
    if (doc && !excludedUrls.has(doc.url)) docsMap.set(doc.url, doc);
  }

  for (const job of openCareers) {
    const doc = careerToDoc(job);
    if (doc) docsMap.set(doc.url, doc);
  }

  for (const member of activeTeam) {
    const doc = teamToDoc(member);
    if (doc) docsMap.set(doc.docId, doc);
  }

  return Array.from(docsMap.values()).filter((d) => isRouteAllowedPublic(d.url));
}

async function syncDocsToSearchCollection(docs = []) {
  if (!isDbConnected() || !docs.length) return;
  try {
    const ops = docs.map((doc) => ({
      updateOne: {
        filter: { docId: doc.docId },
        update: {
          $set: {
            docId: doc.docId,
            sourceType: doc.sourceType,
            contentGroup: doc.contentGroup,
            title: doc.title,
            description: doc.description,
            snippetBody: doc.snippetBody,
            body: doc.body,
            category: doc.category,
            url: doc.url,
            thumbnail: doc.thumbnail,
            keywords: doc.keywords,
            synonyms: doc.synonyms,
            faqs: doc.faqs,
            faqsText: doc.faqsText,
            embedding: doc.embedding,
            embeddingSource: "local-semantic-v1",
            popularityScore: doc.popularityScore,
            isPublished: true,
            isPublic: true,
            publishedAt: doc.publishedAt,
            lastIndexedAt: new Date(),
          },
        },
        upsert: true,
      },
    }));
    await SearchDocument.bulkWrite(ops, { ordered: false });
    const activeIds = docs.map((d) => d.docId);
    await SearchDocument.deleteMany({ docId: { $nin: activeIds } });
  } catch (err) {
    console.warn("[search.service] SearchDocument sync warning:", err?.message || err);
  }
}

/**
 * Builds or returns the cached searchable content index.
 * Accepts optional `overrideDocs` for deterministic isolated tests.
 */
export async function getSearchIndex({ forceRebuild = false, persistToDb = false, overrideDocs = null } = {}) {
  if (Array.isArray(overrideDocs)) {
    const docs = overrideDocs.map(normalizeDocRecord).filter((d) => isRouteAllowedPublic(d.url));
    return { docs, vocab: buildVocabFromDocs(docs) };
  }

  const now = Date.now();
  if (!forceRebuild && indexCache.docs && now - indexCache.builtAt < INDEX_TTL_MS) {
    return { docs: indexCache.docs, vocab: indexCache.vocab };
  }

  if (!forceRebuild && indexCache.promise) {
    return indexCache.promise;
  }

  indexCache.promise = (async () => {
    try {
      const docs = await loadFromMongoDb();
      const vocab = buildVocabFromDocs(docs);
      indexCache.docs = docs;
      indexCache.vocab = vocab;
      indexCache.builtAt = Date.now();
      if (persistToDb) {
        await syncDocsToSearchCollection(docs);
      }
      return { docs, vocab };
    } finally {
      indexCache.promise = null;
    }
  })();

  return indexCache.promise;
}

export async function syncSearchIndex() {
  invalidateSearchIndex();
  const result = await getSearchIndex({ forceRebuild: true, persistToDb: true });
  return {
    indexedCount: result.docs.length,
    vocabSize: result.vocab.size,
    syncedAt: new Date().toISOString(),
  };
}

function escapeRegExp(str = "") {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function extractMatchedSnippet(doc, highlightTerms = []) {
  const source = doc.description || doc.snippetBody || doc.body || "";
  if (!source) return "";
  if (!highlightTerms.length) return source.slice(0, 220);

  const lower = source.toLowerCase();
  let bestIdx = -1;
  for (const term of highlightTerms) {
    const idx = lower.indexOf(term.toLowerCase());
    if (idx !== -1 && (bestIdx === -1 || idx < bestIdx)) {
      bestIdx = idx;
    }
  }

  // Also check body/FAQs if description didn't contain the matched term directly
  if (bestIdx === -1 && doc.snippetBody) {
    const bodyLower = doc.snippetBody.toLowerCase();
    for (const term of highlightTerms) {
      const idx = bodyLower.indexOf(term.toLowerCase());
      if (idx !== -1) {
        const start = Math.max(0, idx - 55);
        const end = Math.min(doc.snippetBody.length, idx + 165);
        const chunk = doc.snippetBody.slice(start, end).trim();
        return `${start > 0 ? "..." : ""}${chunk}${end < doc.snippetBody.length ? "..." : ""}`;
      }
    }
  }

  if (bestIdx <= 80) return source.slice(0, 220);
  const start = Math.max(0, bestIdx - 60);
  const chunk = source.slice(start, start + 210).trim();
  return `...${chunk}${start + 210 < source.length ? "..." : ""}`;
}

function scoreDocument(doc, context) {
  const {
    normQuery,
    rawTokens,
    correctedTokens,
    expandedTokens,
    queryVector,
    intentInfo,
  } = context;

  const meta = doc._searchMeta;
  const titleText = meta.titleLower;
  const keywordsText = meta.keywordsLower;
  const categoryText = meta.categoryLower;
  const descText = meta.descriptionLower;
  const bodyText = meta.bodyLower;

  let exactScore = 0;
  let partialFuzzyScore = 0;
  let intentScore = 0;
  let phraseExactHit = false;
  let exactTitleKeywordHits = 0;
  const matchedTerms = new Set();

  // Level 1: Exact phrase & exact keyword matching
  if (normQuery.length >= 3) {
    if (titleText === normQuery) {
      exactScore += 80;
      phraseExactHit = true;
    } else if (titleText.includes(normQuery)) {
      exactScore += 48;
      phraseExactHit = true;
    }
    if (keywordsText.includes(normQuery)) {
      exactScore += 36;
      phraseExactHit = true;
    }
    if (categoryText.includes(normQuery)) {
      exactScore += 24;
      phraseExactHit = true;
    }
    if (descText.includes(normQuery)) {
      exactScore += 20;
      phraseExactHit = true;
    } else if (bodyText.includes(normQuery)) {
      exactScore += 12;
      phraseExactHit = true;
    }
  }

  let exactTokenHits = 0;
  for (const token of rawTokens) {
    const re = new RegExp(`\\b${escapeRegExp(token)}\\b`, "i");
    let hit = false;
    let strongHit = false;
    if (re.test(titleText)) {
      exactScore += 22;
      matchedTerms.add(token);
      hit = true;
      strongHit = true;
    }
    if (re.test(keywordsText)) {
      exactScore += 16;
      matchedTerms.add(token);
      hit = true;
      strongHit = true;
    }
    if (re.test(categoryText)) {
      exactScore += 10;
      matchedTerms.add(token);
      hit = true;
    }
    if (re.test(descText)) {
      exactScore += 9;
      matchedTerms.add(token);
      hit = true;
    }
    if (!hit && meta.tokenSet.has(token)) {
      exactScore += 5;
      matchedTerms.add(token);
      hit = true;
    }
    if (hit) exactTokenHits += 1;
    if (strongHit) exactTitleKeywordHits += 1;
  }

  if (rawTokens.length > 1 && exactTokenHits === rawTokens.length) {
    exactScore += 24;
  }

  const isExactQualification =
    phraseExactHit ||
    (rawTokens.length === 1 && exactTokenHits === 1 && exactScore >= 14) ||
    (rawTokens.length >= 2 && exactTokenHits === rawTokens.length) ||
    (rawTokens.length >= 2 && exactTitleKeywordHits >= Math.ceil(rawTokens.length * 0.75));

  // Level 2: Partial substring, stemmed, & typo-corrected token matching
  for (const token of correctedTokens) {
    const stem = stemToken(token);
    if (titleText.includes(token)) {
      partialFuzzyScore += 16;
      matchedTerms.add(token);
    } else if (keywordsText.includes(token) || descText.includes(token)) {
      partialFuzzyScore += 11;
      matchedTerms.add(token);
    } else if (meta.stemmedSet.has(stem)) {
      partialFuzzyScore += 10;
      matchedTerms.add(token);
    } else if (bodyText.includes(token)) {
      partialFuzzyScore += 6;
      matchedTerms.add(token);
    }
  }

  // Expanded synonym token scoring
  for (const syn of expandedTokens) {
    if (correctedTokens.includes(syn)) continue;
    if (titleText.includes(syn)) partialFuzzyScore += 6;
    else if (keywordsText.includes(syn)) partialFuzzyScore += 4.5;
    else if (descText.includes(syn)) partialFuzzyScore += 3;
  }

  // Level 3: Semantic Vector Cosine Similarity
  const cosSim = cosineSimilarity(queryVector, doc.embedding);
  const semanticScore = cosSim > 0.14 ? cosSim * 42 : cosSim * 12;

  // Level 4: AI Intent Match Boosting
  if (intentInfo.boostUrls.includes(doc.url)) {
    intentScore += 22;
  }
  if (
    intentInfo.boostCategories.some((cat) =>
      `${doc.category} ${doc.url}`.toLowerCase().includes(cat.toLowerCase()),
    )
  ) {
    intentScore += 12;
  }
  if (doc.sourceType === "service" || doc.sourceType === "service-hub") {
    intentScore += 3;
  }

  // Popularity / priority subtle tie-breaker (bounded 0..8)
  const popularityBonus = Math.min(8, (doc.popularityScore || 50) * 0.08);
  const totalScore = exactScore + partialFuzzyScore + semanticScore + intentScore + popularityBonus;

  let matchLevel = 6;
  let matchType = "recommended";
  const semanticThreshold = intentInfo.primaryIntent === "general" ? 0.45 : 0.32;
  if (isExactQualification && exactScore >= 14) {
    matchLevel = 1;
    matchType = "exact";
  } else if (partialFuzzyScore >= 12 || (exactTokenHits > 0 && exactScore >= 12)) {
    matchLevel = 2;
    matchType = "partial_fuzzy";
  } else if (cosSim >= semanticThreshold) {
    matchLevel = 3;
    matchType = "semantic";
  } else if (intentScore >= 12) {
    matchLevel = 4;
    matchType = "intent";
  } else if (
    doc.contentGroup === "articles" ||
    doc.contentGroup === "case-studies" ||
    doc.contentGroup === "resources"
  ) {
    matchLevel = 5;
    matchType = "related";
  }

  return {
    doc,
    score: Number(totalScore.toFixed(2)),
    exactScore,
    partialFuzzyScore,
    semanticScore,
    cosineSimilarity: Number(cosSim.toFixed(4)),
    intentScore,
    matchLevel,
    matchType,
    matchedTerms: Array.from(matchedTerms).slice(0, 8),
  };
}

function serializeResult(scored, context) {
  const { doc, score, matchLevel, matchType, matchedTerms } = scored;
  const highlightPool = matchedTerms.length
    ? matchedTerms
    : [...context.correctedTokens, ...context.rawTokens].slice(0, 5);

  return {
    id: doc.docId,
    title: doc.title,
    description: doc.description,
    snippet: extractMatchedSnippet(doc, highlightPool),
    contentType: doc.sourceType,
    contentGroup: doc.contentGroup,
    category: doc.category,
    url: doc.url,
    thumbnail: doc.thumbnail || null,
    matchedTerms: highlightPool,
    matchLevel,
    matchType,
    score,
    faqs: doc.faqs?.slice(0, 2) || [],
  };
}

function buildGroupedSections(items = []) {
  const bestMatches = items.slice(0, 4);
  const relevantServices = items
    .filter((i) => i.contentType === "service" || i.contentType === "service-hub")
    .slice(0, 6);
  const relatedArticles = items
    .filter((i) => i.contentType === "article" || i.contentType === "news")
    .slice(0, 5);
  const caseStudies = items
    .filter((i) => i.contentType === "case-study" || i.contentType === "solution")
    .slice(0, 4);
  const recommendedResources = items
    .filter(
      (i) =>
        i.contentType === "page" ||
        i.contentType === "category" ||
        i.contentType === "resource" ||
        i.contentType === "career" ||
        i.contentType === "team",
    )
    .slice(0, 5);

  return {
    bestMatches,
    relevantServices,
    relatedArticles,
    caseStudies,
    recommendedResources,
  };
}

export async function recordSearchAnalytics(payload = {}) {
  if (!isDbConnected() || !payload.query) return;
  try {
    await SearchAnalytics.create({
      eventType: payload.eventType || "search",
      query: sanitizeSearchQuery(payload.query),
      normalizedQuery: normalizeQuery(payload.query),
      intent: payload.intent || "general",
      totalResults: Number(payload.totalResults || 0),
      exactMatchCount: Number(payload.exactMatchCount || 0),
      zeroExactMatch: Boolean(payload.zeroExactMatch),
      fallbackUsed: Boolean(payload.fallbackUsed),
      fallbackLevel: Number(payload.fallbackLevel || 0),
      noUsefulResult: Boolean(payload.noUsefulResult),
      clickedUrl: String(payload.clickedUrl || "").slice(0, 300),
      clickedTitle: String(payload.clickedTitle || "").slice(0, 240),
      clickedType: String(payload.clickedType || "").slice(0, 60),
      clickedPosition: Number(payload.clickedPosition || 0),
      responseTimeMs: Number(payload.responseTimeMs || 0),
      searchEngineMode: payload.searchEngineMode || "hybrid",
    });
  } catch (err) {
    console.warn("[search.analytics] record error:", err?.message || err);
  }
}

/**
 * Generates contextual suggestions grounded strictly in actual indexed website titles & keywords.
 */
export async function getSearchSuggestions(rawQuery = "", options = {}) {
  const limit = Math.min(12, Math.max(1, Number(options.limit) || 8));
  const cleanQuery = sanitizeSearchQuery(rawQuery);
  const norm = normalizeQuery(cleanQuery);
  const { docs, vocab } = await getSearchIndex({ overrideDocs: options.overrideDocs });

  if (!norm) {
    const topIndexed = [...docs]
      .sort((a, b) => b.popularityScore - a.popularityScore)
      .slice(0, limit)
      .map((d) => ({
        text: d.title,
        url: d.url,
        contentType: d.sourceType,
        category: d.category,
      }));
    return {
      query: "",
      suggestions: topIndexed,
      suggestedSearches: CURATED_SUGGESTIONS.slice(0, 6),
    };
  }

  const rawTokens = tokenize(norm, { removeStopwords: false });
  const { correctedTokens } = correctQueryTypos(rawTokens, vocab);
  const expanded = expandTokensWithSynonyms(correctedTokens);
  const qVec = computeSemanticEmbedding(`${norm} ${expanded.join(" ")}`);

  const scored = docs
    .map((doc) => {
      const titleLower = doc._searchMeta.titleLower;
      const kwLower = doc._searchMeta.keywordsLower;
      let s = 0;
      if (titleLower.startsWith(norm)) s += 60;
      else if (titleLower.includes(norm)) s += 42;
      if (kwLower.includes(norm)) s += 26;
      for (const tok of correctedTokens) {
        if (titleLower.includes(tok)) s += 14;
        else if (kwLower.includes(tok)) s += 8;
      }
      s += cosineSimilarity(qVec, doc.embedding) * 20;
      s += (doc.popularityScore || 50) * 0.05;
      return { doc, score: s };
    })
    .filter((entry) => entry.score > 4)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  const suggestions = scored.map(({ doc }) => ({
    text: doc.title,
    url: doc.url,
    contentType: doc.sourceType,
    category: doc.category,
  }));

  // Also build concise search phrase suggestions grounded in matched titles & keywords
  const phraseSet = new Set();
  for (const { doc } of scored) {
    if (phraseSet.size < 6) phraseSet.add(doc.title.split("—")[0].split("|")[0].trim());
  }
  if (phraseSet.size < 4) {
    for (const phrase of CURATED_SUGGESTIONS) {
      if (phraseSet.size >= 6) break;
      phraseSet.add(phrase);
    }
  }

  return {
    query: cleanQuery,
    suggestions,
    suggestedSearches: Array.from(phraseSet),
  };
}

/**
 * Runs the full 7-level hybrid intelligent search pipeline.
 * Guarantees relevant results + zero dead ends on any query.
 */
export async function intelligentSearch(rawQuery = "", options = {}) {
  const startedAt = Date.now();
  const cleanQuery = sanitizeSearchQuery(rawQuery);
  const normQuery = normalizeQuery(cleanQuery);
  const page = Math.max(1, Number(options.page) || 1);
  const limit = Math.min(30, Math.max(1, Number(options.limit) || 12));
  const typeFilter = normalizeQuery(options.type || "");
  const trackAnalytics = options.track !== false;
  const skipCache = Boolean(options.skipCache || Array.isArray(options.overrideDocs));

  const cacheKey = `${normQuery}|p=${page}|l=${limit}|t=${typeFilter}`;
  if (!skipCache && queryCache.has(cacheKey)) {
    const cached = queryCache.get(cacheKey);
    if (Date.now() - cached.cachedAt < QUERY_CACHE_TTL_MS) {
      if (trackAnalytics && cleanQuery) {
        recordSearchAnalytics({
          eventType: "search",
          query: cleanQuery,
          intent: cached.payload.intent,
          totalResults: cached.payload.totalResults,
          exactMatchCount: cached.payload.exactMatchCount,
          zeroExactMatch: cached.payload.exactMatchCount === 0,
          fallbackUsed: cached.payload.fallbackUsed,
          fallbackLevel: cached.payload.fallbackLevel,
          noUsefulResult: cached.payload.fallbackLevel >= 6,
          responseTimeMs: Date.now() - startedAt,
          searchEngineMode: "hybrid-cached",
        });
      }
      return cached.payload;
    }
    queryCache.delete(cacheKey);
  }

  const { docs, vocab } = await getSearchIndex({ overrideDocs: options.overrideDocs });

  // Empty query returns popular curated overview across core Kraviona capabilities (never blank)
  if (!normQuery) {
    const defaultOrdered = [...docs]
      .sort((a, b) => b.popularityScore - a.popularityScore)
      .map((doc) =>
        serializeResult(
          { doc, score: doc.popularityScore, matchLevel: 6, matchType: "recommended", matchedTerms: [] },
          { correctedTokens: [], rawTokens: [] },
        ),
      );

    const paged = defaultOrdered.slice((page - 1) * limit, page * limit);
    const sections = buildGroupedSections(defaultOrdered);
    return {
      query: "",
      correctedQuery: null,
      typoCorrections: {},
      intent: "general",
      intentLabel: "Explore Kraviona",
      results: paged,
      sections,
      suggestions: defaultOrdered.slice(0, 6).map((r) => ({
        text: r.title,
        url: r.url,
        contentType: r.contentType,
        category: r.category,
      })),
      suggestedSearches: CURATED_SUGGESTIONS,
      relatedServices: sections.relevantServices.slice(0, 4),
      relatedArticles: sections.relatedArticles.slice(0, 4),
      contactCta: CONTACT_CONSULTATION_CTA,
      fallbackUsed: false,
      fallbackLevel: 1,
      fallbackMessage: "",
      totalResults: defaultOrdered.length,
      exactMatchCount: defaultOrdered.length,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(defaultOrdered.length / limit)),
      hasMore: page * limit < defaultOrdered.length,
      timingMs: Date.now() - startedAt,
    };
  }

  const rawTokens = tokenize(normQuery, { removeStopwords: true });
  const { correctedTokens, didCorrect, corrections } = correctQueryTypos(rawTokens, vocab);
  const correctedQueryStr = didCorrect ? correctedTokens.join(" ") : null;
  const expandedTokens = expandTokensWithSynonyms(correctedTokens);
  const intentInfo = detectQueryIntent(normQuery, expandedTokens);
  const semanticHint = intentInfo.primaryIntent !== "general" ? intentInfo.intentLabel : "";
  const semanticText = `${normQuery} ${correctedTokens.join(" ")} ${expandedTokens.join(" ")} ${semanticHint}`.trim();
  const queryVector = computeSemanticEmbedding(semanticText);

  const scoringContext = {
    normQuery,
    rawTokens,
    correctedTokens,
    expandedTokens,
    queryVector,
    intentInfo,
  };

  let scoredAll = docs.map((doc) => scoreDocument(doc, scoringContext));

  // Optional AI candidate reranking when external API or local Ollama is active
  let engineMode = "hybrid";
  if (options.useAIRerank !== false) {
    const topForRerank = [...scoredAll]
      .sort((a, b) => b.score - a.score)
      .slice(0, 10)
      .map((s) => s.doc);
    const aiOrder = await rerankCandidatesWithAI(cleanQuery, topForRerank);
    if (aiOrder?.orderedIds?.length) {
      engineMode = "hybrid-ai-rerank";
      const rankBonus = new Map();
      aiOrder.orderedIds.forEach((id, idx) => {
        rankBonus.set(id, Math.max(2, 16 - idx * 1.5));
      });
      scoredAll = scoredAll.map((item) => {
        const bonus = rankBonus.get(item.doc.docId) || 0;
        return bonus ? { ...item, score: Number((item.score + bonus).toFixed(2)) } : item;
      });
    }
  }

  scoredAll.sort((a, b) => b.score - a.score);

  const exactMatches = scoredAll.filter((s) => s.matchLevel === 1);
  const partialOrFuzzyMatches = scoredAll.filter((s) => s.matchLevel === 2);
  const semanticMatches = scoredAll.filter((s) => s.matchLevel === 3);
  const intentMatches = scoredAll.filter((s) => s.matchLevel === 4);

  const hasExact = exactMatches.length > 0;
  const hasPartialOrSemantic = partialOrFuzzyMatches.length > 0 || semanticMatches.length > 0;
  const hasIntentMatches = intentMatches.length > 0;

  let highestFallbackLevel = 1;
  if (!hasExact) {
    if (partialOrFuzzyMatches.length > 0) highestFallbackLevel = 2;
    else if (semanticMatches.length > 0) highestFallbackLevel = 3;
    else if (hasIntentMatches) highestFallbackLevel = 4;
    else highestFallbackLevel = 5;
  }

  // Filter relevant pool for Levels 1–5; if totally unrelated query, promote Level 6 Popular Services + Core Pages + Level 7 Contact CTA
  const semanticPoolThreshold = intentInfo.primaryIntent === "general" ? 0.45 : 0.32;
  let qualified = scoredAll.filter(
    (item) =>
      item.matchLevel === 1 ||
      item.partialFuzzyScore >= 10 ||
      item.cosineSimilarity >= semanticPoolThreshold ||
      item.intentScore >= 12,
  );

  // If query is completely out-of-domain or gibberish, trigger Level 6 + Level 7 fallback
  if (qualified.length < 4) {
    highestFallbackLevel = Math.max(highestFallbackLevel, 6);
    const existingIds = new Set(qualified.map((q) => q.doc.docId));
    const popularFallback = scoredAll
      .filter(
        (item) =>
          !existingIds.has(item.doc.docId) &&
          (item.doc.sourceType === "service" ||
            item.doc.sourceType === "service-hub" ||
            item.doc.sourceType === "article" ||
            item.doc.sourceType === "case-study" ||
            item.doc.url === "/solutions" ||
            item.doc.url === "/pricing" ||
            item.doc.url === "/contact"),
      )
      .sort((a, b) => b.doc.popularityScore - a.doc.popularityScore)
      .slice(0, 10 - qualified.length);
    qualified = [...qualified, ...popularFallback];
  }

  // Always ensure Contact CTA (/contact) is represented when fallback is active (Level 7)
  if (!hasExact && !qualified.some((q) => q.doc.url === "/contact")) {
    const contactItem = scoredAll.find((q) => q.doc.url === "/contact");
    if (contactItem) qualified.push({ ...contactItem, matchLevel: 7, matchType: "contact_cta" });
  }

  let serializedAll = qualified.map((s) => serializeResult(s, scoringContext));

  // Optional contentGroup filter (all | services | articles | case-studies | pages)
  const filteredByType =
    typeFilter && typeFilter !== "all"
      ? serializedAll.filter((r) => r.contentGroup === typeFilter || r.contentType === typeFilter)
      : serializedAll;

  const finalList = filteredByType.length > 0 ? filteredByType : serializedAll;
  const startIdx = (page - 1) * limit;
  const pagedResults = finalList.slice(startIdx, startIdx + limit);
  const sections = buildGroupedSections(serializedAll);

  const fallbackUsed = !hasExact;
  let fallbackMessage = "";
  if (fallbackUsed) {
    if (didCorrect && correctedQueryStr) {
      fallbackMessage = `We couldn't find an exact match for "${cleanQuery}". Showing intelligent results for "${correctedQueryStr}" and related Kraviona resources.`;
    } else if (hasPartialOrSemantic || hasIntentMatches) {
      fallbackMessage = `We couldn't find an exact match, but these ${intentInfo.intentLabel.toLowerCase()} resources may help you.`;
    } else {
      fallbackMessage =
        "We couldn't find an exact match, but these resources may help you. Explore our popular services or book a free 30-minute consultation.";
    }
  }

  const suggestions = serializedAll.slice(0, 6).map((item) => ({
    text: item.title,
    url: item.url,
    contentType: item.contentType,
    category: item.category,
  }));

  const payload = {
    query: cleanQuery,
    correctedQuery: correctedQueryStr,
    typoCorrections: corrections,
    intent: intentInfo.primaryIntent,
    intentLabel: intentInfo.intentLabel,
    results: pagedResults,
    sections,
    suggestions,
    suggestedSearches: Array.from(
      new Set([
        ...sections.relevantServices.slice(0, 3).map((s) => s.title.split("—")[0].trim()),
        ...CURATED_SUGGESTIONS,
      ]),
    ).slice(0, 6),
    relatedServices: sections.relevantServices.slice(0, 4),
    relatedArticles: sections.relatedArticles.slice(0, 4),
    contactCta: CONTACT_CONSULTATION_CTA,
    fallbackUsed,
    fallbackLevel: highestFallbackLevel,
    fallbackMessage,
    totalResults: finalList.length,
    exactMatchCount: exactMatches.length,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(finalList.length / limit)),
    hasMore: startIdx + limit < finalList.length,
    timingMs: Date.now() - startedAt,
  };

  if (!skipCache) {
    if (queryCache.size >= MAX_QUERY_CACHE_SIZE) {
      const oldestKey = queryCache.keys().next().value;
      queryCache.delete(oldestKey);
    }
    queryCache.set(cacheKey, { cachedAt: Date.now(), payload });
  }

  if (trackAnalytics && cleanQuery) {
    recordSearchAnalytics({
      eventType: "search",
      query: cleanQuery,
      intent: intentInfo.primaryIntent,
      totalResults: payload.totalResults,
      exactMatchCount: payload.exactMatchCount,
      zeroExactMatch: payload.exactMatchCount === 0,
      fallbackUsed: payload.fallbackUsed,
      fallbackLevel: payload.fallbackLevel,
      noUsefulResult: payload.fallbackLevel >= 6,
      responseTimeMs: payload.timingMs,
      searchEngineMode: engineMode,
    });
  }

  return payload;
}

export async function getSearchAnalyticsSummary(days = 30) {
  if (!isDbConnected()) {
    return {
      totalSearches: 0,
      totalClicks: 0,
      zeroExactMatchCount: 0,
      fallbackCount: 0,
      noUsefulResultCount: 0,
      popularQueries: [],
      zeroExactQueries: [],
      topClickedUrls: [],
    };
  }

  const since = new Date(Date.now() - Math.max(1, Number(days) || 30) * 86400000);
  const matchWindow = { createdAt: { $gte: since } };

  const [
    totalSearches,
    totalClicks,
    zeroExactMatchCount,
    fallbackCount,
    noUsefulResultCount,
    popularQueries,
    zeroExactQueries,
    topClickedUrls,
  ] = await Promise.all([
    SearchAnalytics.countDocuments({ ...matchWindow, eventType: "search" }),
    SearchAnalytics.countDocuments({ ...matchWindow, eventType: "click" }),
    SearchAnalytics.countDocuments({ ...matchWindow, eventType: "search", zeroExactMatch: true }),
    SearchAnalytics.countDocuments({ ...matchWindow, eventType: "search", fallbackUsed: true }),
    SearchAnalytics.countDocuments({ ...matchWindow, noUsefulResult: true }),
    SearchAnalytics.aggregate([
      { $match: { ...matchWindow, eventType: "search" } },
      { $group: { _id: "$normalizedQuery", count: { $sum: 1 }, avgResults: { $avg: "$totalResults" } } },
      { $sort: { count: -1 } },
      { $limit: 15 },
    ]),
    SearchAnalytics.aggregate([
      { $match: { ...matchWindow, eventType: "search", zeroExactMatch: true } },
      { $group: { _id: "$normalizedQuery", count: { $sum: 1 }, maxFallbackLevel: { $max: "$fallbackLevel" } } },
      { $sort: { count: -1 } },
      { $limit: 15 },
    ]),
    SearchAnalytics.aggregate([
      { $match: { ...matchWindow, eventType: "click", clickedUrl: { $ne: "" } } },
      { $group: { _id: "$clickedUrl", title: { $first: "$clickedTitle" }, clicks: { $sum: 1 } } },
      { $sort: { clicks: -1 } },
      { $limit: 15 },
    ]),
  ]);

  return {
    totalSearches,
    totalClicks,
    zeroExactMatchCount,
    fallbackCount,
    noUsefulResultCount,
    popularQueries,
    zeroExactQueries,
    topClickedUrls,
  };
}
