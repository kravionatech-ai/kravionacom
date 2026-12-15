import slugify from "slugify";
import { config } from "./config.js";

export const BLOG_POST_FIELD_GUIDE = [
  { field: "title", type: "string", required: "create", limit: "10–200 chars (ideal 50–65)", pillar: "SEO", notes: "Primary keyword near start; clear benefit or intent." },
  { field: "slug", type: "string", required: "auto/optional", limit: "^[a-z0-9]+(?:-[a-z0-9]+)*$", pillar: "SEO", notes: "Lowercase hyphenated URL slug. Auto-generated from title on create; avoid changing after publish." },
  { field: "content", type: "string (HTML)", required: "create", limit: "min 10 chars (ideal 900–2500+ words)", pillar: "SEO/AEO/GEO", notes: "Clean semantic HTML (<h2>, <h3>, <p>, <ul>, <ol>, <table>, <blockquote>, <a>, <img alt=...>). Include internal links to /services/... or related posts." },
  { field: "excerpt", type: "string", required: "create", limit: "10–500 chars (ideal 140–240)", pillar: "SEO/AEO", notes: "Rendered as Executive Summary & Hero summary. No HTML tags." },
  { field: "category", type: "string", required: "create", limit: "Published blog category name or slug", pillar: "SEO", notes: "Use list_blog_categories first to pick a valid category slug/name." },
  { field: "primaryTopicCluster", type: "string", required: "create", limit: "e.g. technical-seo, nextjs-architecture", pillar: "SEO/GEO", notes: "Core topical authority pillar slug/name." },
  { field: "supportingTopicClusters", type: "string[]", required: "optional", limit: "2–6 related sub-clusters", pillar: "SEO/GEO", notes: "Secondary topic hubs supporting the main pillar." },
  { field: "featuredImage", type: "object", required: "create (.url)", limit: "{ url*, altText, width, height, sizeInBytes, caption }", pillar: "SEO", notes: "1200x630 (16:9) recommended. altText must describe the visual and naturally include focus keyword." },
  { field: "bannerImage", type: "object", required: "optional", limit: "{ url, altText }", pillar: "UX/SEO", notes: "Optional hero background image for the blog detail page." },
  { field: "gallery", type: "object[]", required: "optional", limit: "[{ url, altText, caption }]", pillar: "SEO", notes: "Supporting diagrams/screenshots with descriptive altText and captions." },
  { field: "videoEmbedded", type: "object", required: "optional", limit: "{ hasVideo, videoUrl, thumbnailUrl, name, duration }", pillar: "SEO/AEO", notes: "duration must follow ISO 8601 e.g. PT5M30S." },
  { field: "quickAnswer", type: "string", required: "recommended", limit: "max 600 chars (ideal 150–350 / 40–60 words)", pillar: "AEO", notes: "Self-contained direct answer rendered in the Direct Answer card for Featured Snippets, AI Overviews, and Voice Search." },
  { field: "tableOfContents", type: "object[]", required: "auto/optional", limit: "[{ heading, anchor, level (2..4) }]", pillar: "AEO", notes: "Jump-link outline. Auto-extracted from <h2>/<h3> tags in content if omitted." },
  { field: "faqSchema", type: "object[]", required: "recommended", limit: "[{ question, answer }] (3–6 items)", pillar: "AEO", notes: "Powers FAQPage JSON-LD & accordion UI. Questions should end with '?' and answers should be 40–80 words." },
  { field: "keyTakeaways", type: "string[]", required: "recommended", limit: "3–6 bullets, each <= 240 chars", pillar: "GEO", notes: "Standalone, fact-dense takeaways lifted verbatim by AI answer engines." },
  { field: "sources", type: "object[]", required: "recommended", limit: "[{ name, publishedDate, title, url, publisher }]", pillar: "GEO/E-E-A-T", notes: "2+ authoritative external citations (official docs, standards, research)." },
  { field: "statistics", type: "object[]", required: "recommended", limit: "[{ stat, source, claim, sourceUrl, year }]", pillar: "GEO/E-E-A-T", notes: "2+ verifiable quantitative data points or benchmarks with year & sourceUrl." },
  { field: "metaTitle", type: "string", required: "recommended", limit: "max 200 chars (ideal 50–60)", pillar: "SEO", notes: "SERP title tag. Keep concise so '| Kraviona' or full title avoids truncation." },
  { field: "metaDescription", type: "string", required: "recommended", limit: "max 300 chars (ideal 140–160)", pillar: "SEO", notes: "Compelling SERP snippet with focus keyword and clear value proposition." },
  { field: "focusKeywords", type: "string[]", required: "recommended", limit: "1–3 primary target keywords (lowercase)", pillar: "SEO", notes: "Primary ranking targets; focusKeywords[0] auto-fills missing featuredImage.altText." },
  { field: "keywords", type: "string[]", required: "optional", limit: "3–8 related keywords (lowercase)", pillar: "SEO", notes: "Supporting search queries." },
  { field: "semanticKeywords", type: "string[]", required: "optional", limit: "5–12 LSI / entity terms (lowercase)", pillar: "SEO/GEO", notes: "Related concepts, entities, and co-occurring technical terms." },
  { field: "tags", type: "string[]", required: "optional", limit: "3–6 lowercase tags", pillar: "SEO", notes: "Taxonomy/discovery tags shown on article cards and pages." },
  { field: "canonicalUrl", type: "string", required: "auto/optional", limit: "https://www.kraviona.com/<category>/<slug>", pillar: "SEO", notes: "Always trailing-slash-free canonical URL on www.kraviona.com." },
  { field: "isNoIndex", type: "boolean", required: "optional", limit: "default false", pillar: "SEO", notes: "Set true only for gated/duplicate/experimental drafts." },
  { field: "isNoFollow", type: "boolean", required: "optional", limit: "default false", pillar: "SEO", notes: "Set true only when links on page shouldn't pass authority." },
  { field: "schemaType", type: "enum", required: "optional", limit: "BlogPosting | Article | NewsArticle | HowTo | Review | FAQPage", pillar: "SEO/AEO", notes: "Default BlogPosting; frontend upgrades guides/tutorials to TechArticle when Article/default." },
  { field: "structuredDataOverride", type: "object|null", required: "optional", limit: "Valid JSON-LD object or null", pillar: "SEO/AEO", notes: "Optional custom JSON-LD escape hatch." },
  { field: "language", type: "string", required: "optional", limit: "default 'en'", pillar: "SEO", notes: "ISO language code (e.g. 'en', 'en-IN', 'hi')." },
  { field: "alternateLanguageVersions", type: "object[]", required: "optional", limit: "[{ language, url }]", pillar: "SEO", notes: "Hreflang alternate URLs if localized versions exist." },
  { field: "ogTitle", type: "string", required: "auto/optional", limit: "defaults to metaTitle/title", pillar: "Social/SEO", notes: "Open Graph title." },
  { field: "ogDescription", type: "string", required: "auto/optional", limit: "defaults to metaDescription/excerpt", pillar: "Social/SEO", notes: "Open Graph description." },
  { field: "ogImage", type: "string", required: "auto/optional", limit: "defaults to featuredImage.url", pillar: "Social/SEO", notes: "1200x630 Open Graph image URL." },
  { field: "twitterTitle", type: "string", required: "auto/optional", limit: "defaults to ogTitle", pillar: "Social", notes: "X/Twitter card title." },
  { field: "twitterDescription", type: "string", required: "auto/optional", limit: "defaults to ogDescription", pillar: "Social", notes: "X/Twitter card description." },
  { field: "twitterCard", type: "enum", required: "optional", limit: "summary | summary_large_image", pillar: "Social", notes: "Default 'summary_large_image'." },
  { field: "relatedPosts", type: "string[]", required: "optional", limit: "Array of 24-char MongoDB ObjectIds", pillar: "SEO/GEO", notes: "Internal links to closely related cluster posts." },
  { field: "reviewedBy", type: "object", required: "recommended", limit: "{ name, jobTitle, credentialUrl }", pillar: "E-E-A-T", notes: "Named technical reviewer / fact-checker with LinkedIn or author credential URL." },
  { field: "lastReviewedAt", type: "string (ISO date)", required: "recommended", limit: "ISO 8601 date-time", pillar: "E-E-A-T/GEO", notes: "Freshness signal showing when facts/code were verified." },
  { field: "nextReviewDueAt", type: "string (ISO date)", required: "optional", limit: "ISO 8601 date-time", pillar: "E-E-A-T", notes: "Scheduled content decay review date (e.g. +90 or +180 days)." },
  { field: "contentSourceType", type: "enum", required: "optional", limit: "Human | AI-Assisted | AI-Generated", pillar: "E-E-A-T", notes: "Transparency signal; default 'Human'." },
  { field: "isAccessibleForFree", type: "boolean", required: "optional", limit: "default true", pillar: "SEO", notes: "Schema.org isAccessibleForFree flag." },
  { field: "isCommentEnabled", type: "boolean", required: "optional", limit: "default true", pillar: "Engagement", notes: "Enables reader comments on the blog post." },
  { field: "status", type: "enum", required: "optional", limit: "draft | published | scheduled | archived", pillar: "Publishing", notes: "Default 'draft'. Prefer 'draft' for review before publishing." },
  { field: "scheduledAt", type: "string (ISO date)", required: "when scheduled", limit: "Future ISO 8601 date-time", pillar: "Publishing", notes: "Required and must be in the future when status is 'scheduled'." },
];

export const BLOG_GUIDELINES_MARKDOWN = `# Kraviona Blog Post Playbook: Full SEO + AEO + GEO + E-E-A-T Guidelines

This MCP server manages **blog posts only** (\`contentType: "blog"\`). News items and other site modules are intentionally excluded.

---

## 1. SEO (Search Engine Optimization) Guidelines
- **URL & Canonical**:
  - Public URL format: \`https://www.kraviona.com/<category-slug>/<post-slug>\` (trailing-slash-free, \`www.kraviona.com\`).
  - Keep \`slug\` lowercase alphanumeric with hyphens (\`^[a-z0-9]+(?:-[a-z0-9]+)*$\`), short (3–6 words), and containing the primary keyword.
  - **Never change \`slug\` on an already published post** unless you intentionally need a new URL (updating \`title\` alone in this MCP preserves the existing slug automatically).
- **Title & Meta Tags**:
  - \`title\`: 10–200 chars allowed; **50–65 chars optimal** with focus keyword near the beginning.
  - \`metaTitle\`: **50–60 chars optimal** (frontend adds \`| Kraviona\` only if omitted and <= 60 chars).
  - \`metaDescription\`: **140–160 chars optimal**; include focus keyword + clear benefit/CTA.
  - \`excerpt\`: **140–240 chars optimal** (plain text, 10–500 allowed). Rendered in the Executive Summary & Hero.
- **Keyword & Cluster Architecture**:
  - \`focusKeywords\`: 1–3 primary target phrases (lowercase).
  - \`keywords\`: 3–8 secondary long-tail terms.
  - \`semanticKeywords\`: 5–12 entity / LSI concepts so search engines understand full topical depth.
  - \`primaryTopicCluster\` (required): main pillar slug (e.g., \`technical-seo\`, \`nextjs-development\`, \`ai-automation\`, \`mern-stack\`).
  - \`supportingTopicClusters\`: 2–6 adjacent sub-topic clusters.
  - \`tags\`: 3–6 lowercase topic tags.
- **Media & Core Web Vitals SEO**:
  - \`featuredImage.url\` (required): 1200x630 (16:9) image URL.
  - \`featuredImage.altText\`: descriptive alt text containing the focus keyword naturally.
  - \`bannerImage\`, \`gallery\`, \`videoEmbedded\` (\`duration\` must be ISO 8601 like \`PT5M30S\`).
- **Social Cards & Robots**:
  - \`ogTitle\`, \`ogDescription\`, \`ogImage\`, \`twitterTitle\`, \`twitterDescription\`, \`twitterCard\` (\`summary_large_image\`).
  - Keep \`isNoIndex: false\` and \`isNoFollow: false\` for public ranking articles.
  - Set \`schemaType\` accurately (\`BlogPosting\`, \`Article\`, \`HowTo\`, \`Review\`, or \`FAQPage\`).
- **Internal Linking**:
  - Include 2+ contextual internal links inside \`content\` to relevant Kraviona pages (e.g. \`/services/technical-seo\`, \`/services/nextjs-development\`, \`/services/mern-stack-development\`, \`/services/ai-automation\`, or other \`https://www.kraviona.com/<category>/<slug>\` guides).
  - Populate \`relatedPosts\` with ObjectIds of 2–3 related cluster posts.

---

## 2. AEO (Answer Engine Optimization) Guidelines
Goal: Win Google Featured Snippets, People Also Ask (PAA), Voice Search, and AI Overviews.
- **\`quickAnswer\` (Critical AEO Field)**:
  - Write **40–60 words (150–350 chars, max 600)** in crisp, plain language directly answering the post's core question.
  - Start with a direct definition or verdict ("X is...", "To achieve X, ..."). No fluff or "In this article we will...".
  - Rendered prominently in Kraviona's **Direct Answer** card near the top of the article.
- **\`faqSchema\` (Critical AEO Field)**:
  - Include **3–6 real user questions** matching PAA / conversational queries (ending with \`?\`).
  - Write **40–80 word direct answers** in plain text (avoid HTML inside FAQ answers).
  - Automatically emitted as \`FAQPage\` JSON-LD structured data and rendered as an interactive FAQ accordion.
- **\`tableOfContents\` & Scannable Structure**:
  - Use **at least 3–6 \`<h2>\` headings** (ideally question-based or clear task-based headings) and supporting \`<h3>\` subheadings inside \`content\`.
  - Populate \`tableOfContents\` as \`[{ heading, anchor, level }]\` (auto-extracted from \`<h2>\`/\`<h3>\` if omitted).
  - Use \`<ol>\` numbered lists for step-by-step workflows and \`<table>\` for feature/cost/benchmark comparisons.

---

## 3. GEO (Generative Engine Optimization) Guidelines
Goal: Maximize citation probability in ChatGPT Search, Perplexity, Google AI Overviews, Claude, and Gemini (plus \`/llms.txt\`).
- **\`keyTakeaways\` (Critical GEO Field)**:
  - Provide **3–6 standalone, fact-dense bullet points** (each **<= 240 chars**).
  - Every bullet must make complete sense out of context so AI models can lift it verbatim into answers.
- **\`sources\` (External Authority Citations)**:
  - Provide **2+ primary, authoritative sources** (\`name\`, \`title\`, \`url\`, \`publisher\`, \`publishedDate\`).
  - Prefer official docs (Google Search Central, Next.js, W3C, MDN, RFCs, peer-reviewed studies).
- **\`statistics\` (Verifiable Quantitative Claims)**:
  - Provide **2+ specific numbers, percentages, or benchmarks** (\`stat\`, \`claim\`, \`source\`, \`sourceUrl\`, \`year\`).
  - Concrete numbers with attribution dramatically increase LLM citation rates.
- **Content Depth & Clarity**:
  - Aim for **900–2500+ words** of original engineering/implementation depth with code examples, trade-offs, and entity-rich explanations.

---

## 4. E-E-A-T (Experience, Expertise, Authoritativeness, Trustworthiness)
- **\`reviewedBy\`**: \`{ name, jobTitle, credentialUrl }\` — name the technical reviewer / architect.
- **\`lastReviewedAt\`** & **\`nextReviewDueAt\`**: ISO date-times to track technical freshness and prevent content decay.
- **\`contentSourceType\`**: \`"Human"\` | \`"AI-Assisted"\` | \`"AI-Generated"\` (Google content provenance signal).
- **\`isAccessibleForFree\`**: \`true\` unless explicitly paywalled.

---

## 5. Recommended Workflow with This MCP
1. Call \`list_blog_categories\` to inspect valid published blog categories.
2. Call \`list_blog_posts\` to check existing posts (avoid keyword cannibalization and find \`relatedPosts\` IDs / internal link targets).
3. Draft the article using all SEO + AEO + GEO + E-E-A-T fields, then call \`audit_blog_post\` (or pass directly to \`create_blog_post\` / \`update_blog_post\`) to verify a **90+/100** score before setting \`status: "published"\`.
`;

export const normalizeSlug = (value = "") =>
  slugify(String(value || "").toLowerCase().trim(), {
    lower: true,
    strict: true,
  });

export const stripHtml = (html = "") =>
  String(html || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();

export const extractTableOfContents = (html = "") => {
  const headings = [];
  const regex = /<h([2-4])[^>]*>([\s\S]*?)<\/h\1>/gi;
  let match;
  while ((match = regex.exec(String(html || ""))) !== null) {
    const level = Number(match[1]);
    const heading = stripHtml(match[2]);
    if (heading) {
      headings.push({
        heading,
        anchor: normalizeSlug(heading),
        level,
      });
    }
  }
  return headings;
};

/**
 * Applies non-destructive smart defaults (TOC extraction, canonical URL, social card fallbacks,
 * featuredImage altText fallback) while keeping user-provided values untouched.
 */
export const applySmartBlogDefaults = (payload = {}, categorySlugFallback = "blog") => {
  const next = { ...payload };

  if (!next.slug && next.title) {
    next.slug = normalizeSlug(next.title);
  } else if (next.slug) {
    next.slug = normalizeSlug(next.slug);
  }

  const resolvedCatSlug =
    normalizeSlug(
      typeof next.category === "string"
        ? next.category
        : next.category?.slug || categorySlugFallback,
    ) || "blog";

  if (next.content && (!Array.isArray(next.tableOfContents) || next.tableOfContents.length === 0)) {
    const extracted = extractTableOfContents(next.content);
    if (extracted.length > 0) {
      next.tableOfContents = extracted;
    }
  }

  if (!next.canonicalUrl && next.slug) {
    next.canonicalUrl = `${config.siteUrl}/${resolvedCatSlug}/${next.slug}`;
  }

  if (next.featuredImage && typeof next.featuredImage === "object") {
    next.featuredImage = { ...next.featuredImage };
    if (!next.featuredImage.altText) {
      const fallbackAlt =
        (Array.isArray(next.focusKeywords) && next.focusKeywords[0]) ||
        next.title ||
        "";
      if (fallbackAlt) next.featuredImage.altText = String(fallbackAlt).trim();
    }
  }

  if (!next.metaTitle && next.title) {
    next.metaTitle = String(next.title).trim().slice(0, 60);
  }
  if (!next.metaDescription && next.excerpt) {
    next.metaDescription = String(next.excerpt).trim().slice(0, 160);
  }
  if (!next.ogTitle && (next.metaTitle || next.title)) {
    next.ogTitle = String(next.metaTitle || next.title).trim();
  }
  if (!next.ogDescription && (next.metaDescription || next.excerpt)) {
    next.ogDescription = String(next.metaDescription || next.excerpt).trim();
  }
  if (!next.ogImage && next.featuredImage?.url) {
    next.ogImage = next.featuredImage.url;
  }
  if (!next.twitterTitle && next.ogTitle) {
    next.twitterTitle = next.ogTitle;
  }
  if (!next.twitterDescription && next.ogDescription) {
    next.twitterDescription = next.ogDescription;
  }

  // Always enforce blog contentType
  next.contentType = "blog";
  return next;
};

/**
 * Evaluates a blog post against Kraviona's full SEO + AEO + GEO + E-E-A-T rubric (100 points total).
 */
export const auditBlogPost = (post = {}) => {
  const title = String(post.title || "").trim();
  const slug = String(post.slug || "").trim();
  const excerpt = stripHtml(post.excerpt || "");
  const quickAnswer = stripHtml(post.quickAnswer || "");
  const metaTitle = String(post.metaTitle || title).trim();
  const metaDesc = String(post.metaDescription || excerpt).trim();
  const content = String(post.content || "");
  const plainBody = stripHtml(content);
  const words = plainBody ? plainBody.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;

  const h2Count = (content.match(/<h2\b/gi) || []).length;
  const h3Count = (content.match(/<h3\b/gi) || []).length;
  const hasStructuredBlocks = /<(ul|ol|table)\b/i.test(content);
  const hasInternalLink =
    /href=["'](?:\/|https?:\/\/(?:www\.)?kraviona\.com)/i.test(content) ||
    (Array.isArray(post.relatedPosts) && post.relatedPosts.length > 0);

  const focusKeywords = Array.isArray(post.focusKeywords) ? post.focusKeywords.filter(Boolean) : [];
  const allKeywords = [
    ...focusKeywords,
    ...(Array.isArray(post.keywords) ? post.keywords.filter(Boolean) : []),
    ...(Array.isArray(post.semanticKeywords) ? post.semanticKeywords.filter(Boolean) : []),
  ];
  const primaryKw = String(focusKeywords[0] || "").toLowerCase();
  const kwInTitleOrMeta = !primaryKw || title.toLowerCase().includes(primaryKw) || metaTitle.toLowerCase().includes(primaryKw);

  const hasFeaturedImage = Boolean(post.featuredImage?.url && String(post.featuredImage.url).trim());
  const hasAltText = Boolean(post.featuredImage?.altText && String(post.featuredImage.altText).trim());
  const hasSocialCards = Boolean((post.ogTitle || metaTitle) && (post.ogDescription || metaDesc) && (post.ogImage || post.featuredImage?.url));
  const hasCanonical = Boolean(post.canonicalUrl && String(post.canonicalUrl).startsWith("https://www.kraviona.com/"));

  const takeaways = Array.isArray(post.keyTakeaways)
    ? post.keyTakeaways.filter((t) => typeof t === "string" && t.trim() && t.trim().length <= 240)
    : [];
  const faqs = Array.isArray(post.faqSchema)
    ? post.faqSchema.filter((f) => f?.question?.trim() && f?.answer?.trim())
    : [];
  const toc = Array.isArray(post.tableOfContents) && post.tableOfContents.length > 0
    ? post.tableOfContents
    : extractTableOfContents(content);
  const sources = Array.isArray(post.sources)
    ? post.sources.filter((s) => s?.url || s?.title || s?.name)
    : [];
  const stats = Array.isArray(post.statistics)
    ? post.statistics.filter((s) => (s?.stat || s?.claim) && (s?.source || s?.sourceUrl))
    : [];

  const hasCluster = Boolean(post.primaryTopicCluster && String(post.primaryTopicCluster).trim());
  const hasReviewer = Boolean(post.reviewedBy?.name && String(post.reviewedBy.name).trim());
  const hasReviewDate = Boolean(post.lastReviewedAt);

  const checks = [
    // SEO (40 pts)
    {
      id: "seo_title_slug",
      pillar: "SEO",
      label: "Title (10–70 ideal, <=200) & valid slug",
      maxPoints: 8,
      earnedPoints: title.length >= 10 && title.length <= 200 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ? (title.length <= 75 ? 8 : 6) : 0,
      passed: title.length >= 10 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug),
      fix: "Set title (50–65 chars ideal) and lowercase hyphenated slug.",
    },
    {
      id: "seo_meta",
      pillar: "SEO",
      label: "Meta title (30–65 chars) & meta description (110–170 chars)",
      maxPoints: 8,
      earnedPoints:
        metaTitle.length >= 25 && metaTitle.length <= 75 && metaDesc.length >= 100 && metaDesc.length <= 180
          ? 8
          : metaTitle.length >= 20 && metaDesc.length >= 60
          ? 4
          : 0,
      passed: metaTitle.length >= 25 && metaTitle.length <= 75 && metaDesc.length >= 100 && metaDesc.length <= 180,
      fix: "Optimize metaTitle (50–60 chars) and metaDescription (140–160 chars).",
    },
    {
      id: "seo_keywords_cluster",
      pillar: "SEO",
      label: "Focus/semantic keywords + primaryTopicCluster",
      maxPoints: 8,
      earnedPoints: (focusKeywords.length >= 1 && allKeywords.length >= 3 && hasCluster && kwInTitleOrMeta)
        ? 8
        : (allKeywords.length >= 1 && hasCluster ? 4 : 0),
      passed: focusKeywords.length >= 1 && allKeywords.length >= 3 && hasCluster && kwInTitleOrMeta,
      fix: "Add 1–3 focusKeywords (include primary keyword in title/meta), 3+ semanticKeywords/keywords, and primaryTopicCluster.",
    },
    {
      id: "seo_media_social",
      pillar: "SEO",
      label: "Featured image + altText + OG/Twitter cards + canonicalUrl",
      maxPoints: 8,
      earnedPoints: (hasFeaturedImage && hasAltText ? 4 : 0) + (hasSocialCards ? 2 : 0) + (hasCanonical ? 2 : 0),
      passed: hasFeaturedImage && hasAltText && hasSocialCards && hasCanonical,
      fix: "Ensure featuredImage.url, descriptive altText, OG/Twitter tags, and canonicalUrl on https://www.kraviona.com/...",
    },
    {
      id: "seo_internal_links",
      pillar: "SEO",
      label: "Internal links in content or relatedPosts",
      maxPoints: 8,
      earnedPoints: hasInternalLink ? 8 : 0,
      passed: hasInternalLink,
      fix: "Add contextual internal links (/services/... or https://www.kraviona.com/...) in content and populate relatedPosts.",
    },

    // AEO (28 pts)
    {
      id: "aeo_quick_answer",
      pillar: "AEO",
      label: "Quick Answer box (120–450 chars direct answer)",
      maxPoints: 10,
      earnedPoints:
        quickAnswer.length >= 120 && quickAnswer.length <= 600
          ? 10
          : quickAnswer.length >= 40
          ? 6
          : 0,
      passed: quickAnswer.length >= 120 && quickAnswer.length <= 600,
      fix: "Write a crisp 40–60 word (150–350 char) direct answer in quickAnswer for Featured Snippets & Voice/AI answers.",
    },
    {
      id: "aeo_faq",
      pillar: "AEO",
      label: "FAQ Schema items (3+ Q&As)",
      maxPoints: 10,
      earnedPoints: faqs.length >= 3 ? 10 : faqs.length >= 1 ? 5 : 0,
      passed: faqs.length >= 3,
      fix: "Add 3–6 real user Q&As in faqSchema (question ending with '?', 40–80 word direct answer).",
    },
    {
      id: "aeo_structure_toc",
      pillar: "AEO",
      label: "Structured headings (2+ H2s), lists/tables & TOC",
      maxPoints: 8,
      earnedPoints: (h2Count >= 2 ? 4 : h2Count === 1 ? 2 : 0) + (toc.length >= 2 ? 2 : 0) + (hasStructuredBlocks || h3Count >= 1 ? 2 : 0),
      passed: h2Count >= 2 && toc.length >= 2 && (hasStructuredBlocks || h3Count >= 1),
      fix: "Use 2+ <h2> sections, <ul>/<ol>/<table> blocks, and populate tableOfContents.",
    },

    // GEO (24 pts)
    {
      id: "geo_takeaways",
      pillar: "GEO",
      label: "Key Takeaways (3–6 standalone citable bullets <=240 chars)",
      maxPoints: 8,
      earnedPoints: takeaways.length >= 3 ? 8 : takeaways.length >= 1 ? 4 : 0,
      passed: takeaways.length >= 3,
      fix: "Add 3–6 standalone, fact-dense keyTakeaways (each <= 240 chars).",
    },
    {
      id: "geo_sources_stats",
      pillar: "GEO",
      label: "Authoritative sources (2+) & verifiable statistics (2+)",
      maxPoints: 10,
      earnedPoints: (sources.length >= 2 ? 5 : sources.length === 1 ? 2 : 0) + (stats.length >= 2 ? 5 : stats.length === 1 ? 2 : 0),
      passed: sources.length >= 2 && stats.length >= 2,
      fix: "Add 2+ primary sources (name, title, url, publisher) and 2+ quantitative statistics (stat, claim, source, sourceUrl, year).",
    },
    {
      id: "geo_depth",
      pillar: "GEO",
      label: "Content depth (800+ words optimal, 300+ minimum)",
      maxPoints: 6,
      earnedPoints: wordCount >= 800 ? 6 : wordCount >= 300 ? 4 : wordCount >= 100 ? 1 : 0,
      passed: wordCount >= 800,
      fix: "Expand content to 800–1500+ words with concrete examples, trade-offs, and entity depth.",
    },

    // E-E-A-T (8 pts)
    {
      id: "eeat_review",
      pillar: "E-E-A-T",
      label: "Technical reviewer (reviewedBy) & freshness date (lastReviewedAt)",
      maxPoints: 8,
      earnedPoints: (hasReviewer ? 4 : 0) + (hasReviewDate ? 4 : 0),
      passed: hasReviewer && hasReviewDate,
      fix: "Set reviewedBy ({ name, jobTitle, credentialUrl }) and lastReviewedAt (ISO date).",
    },
  ];

  const sumPillar = (pillar) => {
    const items = checks.filter((c) => c.pillar === pillar);
    const earned = items.reduce((acc, c) => acc + c.earnedPoints, 0);
    const max = items.reduce((acc, c) => acc + c.maxPoints, 0);
    return { earned, max, percent: max ? Math.round((earned / max) * 100) : 0 };
  };

  const score = Math.min(
    100,
    checks.reduce((acc, c) => acc + c.earnedPoints, 0),
  );

  const grade =
    score >= 90 ? "A+" : score >= 80 ? "A" : score >= 70 ? "B" : score >= 55 ? "C" : "D";

  const recommendations = checks
    .filter((c) => !c.passed)
    .map((c) => `[${c.pillar}] ${c.fix}`);

  return {
    score,
    grade,
    readyToPublish: score >= 70 && !post.isNoIndex,
    wordCount,
    estimatedReadingTimeMinutes: Math.max(1, Math.round(wordCount / 200)),
    pillars: {
      SEO: sumPillar("SEO"),
      AEO: sumPillar("AEO"),
      GEO: sumPillar("GEO"),
      "E-E-A-T": sumPillar("E-E-A-T"),
    },
    checks: checks.map(({ id, pillar, label, earnedPoints, maxPoints, passed }) => ({
      id,
      pillar,
      label,
      earnedPoints,
      maxPoints,
      passed,
    })),
    recommendations,
  };
};
