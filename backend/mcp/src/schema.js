// Complete JSON Schema definitions matching backend/src/models/blog/post.model.js
// Strictly scoped to blog posts (contentType = "blog").

const objectIdPattern = "^[a-fA-F0-9]{24}$";
const slugPattern = "^[a-z0-9]+(?:-[a-z0-9]+)*$";
const isoDurationPattern = "^PT(\\d+H)?(\\d+M)?(\\d+S)?$";

export const featuredImageSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    url: { type: "string", description: "Required featured image URL (1200x630 16:9 recommended)." },
    altText: { type: "string", description: "Descriptive alt text containing focus keyword naturally." },
    width: { type: "number" },
    height: { type: "number" },
    sizeInBytes: { type: "number" },
    caption: { type: "string" },
  },
};

export const bannerImageSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    url: { type: "string", description: "Optional hero banner image URL." },
    altText: { type: "string" },
  },
};

export const galleryItemSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    url: { type: "string" },
    altText: { type: "string" },
    caption: { type: "string" },
  },
};

export const videoEmbeddedSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    hasVideo: { type: "boolean", default: false },
    videoUrl: { type: "string" },
    thumbnailUrl: { type: "string" },
    name: { type: "string" },
    duration: {
      type: "string",
      pattern: isoDurationPattern,
      description: "ISO 8601 duration, e.g. PT5M30S.",
    },
  },
};

export const tocItemSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    heading: { type: "string" },
    anchor: { type: "string" },
    level: { type: "number", minimum: 2, maximum: 4, default: 2 },
  },
};

export const faqItemSchema = {
  type: "object",
  additionalProperties: false,
  required: ["question", "answer"],
  properties: {
    question: { type: "string", description: "User question ending with '?'." },
    answer: { type: "string", description: "Direct 40-80 word answer in plain text." },
  },
};

export const sourceItemSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    name: { type: "string", description: "Source/article short name (used by admin editor)." },
    publishedDate: { type: "string", description: "Publication date string (e.g. 2026-05-12)." },
    title: { type: "string", description: "Full title of the cited source." },
    url: { type: "string", description: "Canonical URL of the cited source." },
    publisher: { type: "string", description: "Publishing organization (e.g. Google Search Central, MDN)." },
  },
};

export const statisticItemSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    stat: { type: "string", description: "Headline metric or percentage (e.g. '42% faster LCP')." },
    source: { type: "string", description: "Name of source/study." },
    claim: { type: "string", description: "Full factual claim backed by the statistic." },
    sourceUrl: { type: "string", description: "URL to verify the statistic." },
    year: { type: "number", description: "Year of study or benchmark (e.g. 2026)." },
  },
};

export const reviewedBySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    name: { type: "string" },
    jobTitle: { type: "string" },
    credentialUrl: { type: "string" },
  },
};

export const alternateLangSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    language: { type: "string", description: "BCP-47 / ISO language tag, e.g. en-IN, hi." },
    url: { type: "string", description: "Absolute URL of localized version." },
  },
};

export const blogPostFieldsProperties = {
  // 1. Core content
  title: {
    type: "string",
    minLength: 10,
    maxLength: 200,
    description: "SEO blog title (10-200 chars, ideal 50-65 chars with focus keyword).",
  },
  slug: {
    type: "string",
    pattern: slugPattern,
    description: "Lowercase hyphenated URL slug. Auto-generated from title on create.",
  },
  content: {
    type: "string",
    minLength: 10,
    description: "Full HTML blog content with <h2>/<h3> sections, lists, tables, code, and internal links.",
  },
  excerpt: {
    type: "string",
    minLength: 10,
    maxLength: 500,
    description: "Plain-text summary (10-500 chars, ideal 140-240 chars) rendered in Hero & Executive Summary.",
  },
  category: {
    type: "string",
    description: "Published blog category name or slug (use list_blog_categories to inspect valid options).",
  },
  primaryTopicCluster: {
    type: "string",
    description: "Primary topical authority pillar (e.g. technical-seo, nextjs-development, ai-automation).",
  },
  supportingTopicClusters: {
    type: "array",
    items: { type: "string" },
    description: "Secondary topic cluster slugs/names.",
  },
  tags: {
    type: "array",
    items: { type: "string" },
    description: "3-6 lowercase discovery tags.",
  },

  // 2. AEO fields
  quickAnswer: {
    type: "string",
    maxLength: 600,
    description: "AEO direct answer box (40-60 words / 150-350 chars, max 600) for Featured Snippets & AI Overviews.",
  },
  tableOfContents: {
    type: "array",
    items: tocItemSchema,
    description: "AEO jump-link outline [{ heading, anchor, level }]. Auto-extracted from HTML headings if omitted.",
  },
  faqSchema: {
    type: "array",
    items: faqItemSchema,
    description: "AEO FAQPage JSON-LD items [{ question, answer }] (3-6 real user Q&As recommended).",
  },

  // 3. GEO fields
  keyTakeaways: {
    type: "array",
    items: { type: "string", maxLength: 240 },
    description: "GEO standalone citable facts (3-6 bullets, each <= 240 chars).",
  },
  sources: {
    type: "array",
    items: sourceItemSchema,
    description: "GEO authoritative external citations [{ name, publishedDate, title, url, publisher }].",
  },
  statistics: {
    type: "array",
    items: statisticItemSchema,
    description: "GEO verifiable quantitative claims [{ stat, source, claim, sourceUrl, year }].",
  },

  // 4. Media
  featuredImage: featuredImageSchema,
  bannerImage: bannerImageSchema,
  gallery: {
    type: "array",
    items: galleryItemSchema,
  },
  videoEmbedded: videoEmbeddedSchema,

  // 5. Technical SEO
  metaTitle: {
    type: "string",
    maxLength: 200,
    description: "SERP meta title (ideal 50-60 chars).",
  },
  metaDescription: {
    type: "string",
    maxLength: 300,
    description: "SERP meta description (ideal 140-160 chars).",
  },
  focusKeywords: {
    type: "array",
    items: { type: "string" },
    description: "1-3 primary target keywords (lowercase).",
  },
  keywords: {
    type: "array",
    items: { type: "string" },
    description: "Secondary target keywords (lowercase).",
  },
  semanticKeywords: {
    type: "array",
    items: { type: "string" },
    description: "LSI & entity keywords for topical completeness.",
  },
  canonicalUrl: {
    type: "string",
    description: "Absolute canonical URL (https://www.kraviona.com/<category>/<slug>).",
  },
  isNoIndex: { type: "boolean", default: false },
  isNoFollow: { type: "boolean", default: false },
  schemaType: {
    type: "string",
    enum: ["BlogPosting", "Article", "NewsArticle", "HowTo", "Review", "FAQPage"],
    default: "BlogPosting",
  },
  structuredDataOverride: {
    type: ["object", "null"],
    additionalProperties: true,
    description: "Optional custom JSON-LD override object or null.",
  },
  language: { type: "string", default: "en" },
  alternateLanguageVersions: {
    type: "array",
    items: alternateLangSchema,
  },

  // 6. Social cards
  ogTitle: { type: "string" },
  ogDescription: { type: "string" },
  ogImage: { type: "string" },
  twitterTitle: { type: "string" },
  twitterDescription: { type: "string" },
  twitterCard: {
    type: "string",
    enum: ["summary", "summary_large_image"],
    default: "summary_large_image",
  },

  // 7. E-E-A-T & Internal Linking
  relatedPosts: {
    type: "array",
    items: { type: "string", pattern: objectIdPattern },
    description: "Array of 24-char MongoDB ObjectIds of related blog posts.",
  },
  reviewedBy: reviewedBySchema,
  lastReviewedAt: { type: "string", format: "date-time" },
  nextReviewDueAt: { type: "string", format: "date-time" },
  contentSourceType: {
    type: "string",
    enum: ["Human", "AI-Assisted", "AI-Generated"],
    default: "Human",
  },
  isAccessibleForFree: { type: "boolean", default: true },
  isCommentEnabled: { type: "boolean", default: true },

  // 8. Publishing Status
  status: {
    type: "string",
    enum: ["draft", "published", "scheduled", "archived"],
    default: "draft",
  },
  scheduledAt: {
    type: "string",
    format: "date-time",
    description: "Future ISO date-time; required when status is 'scheduled'.",
  },
};

export const createBlogPostInputSchema = {
  type: "object",
  additionalProperties: false,
  required: ["title", "content", "excerpt", "primaryTopicCluster", "category", "featuredImage"],
  properties: {
    ...blogPostFieldsProperties,
    featuredImage: {
      ...featuredImageSchema,
      required: ["url"],
    },
    autoFill: {
      type: "boolean",
      default: true,
      description: "Auto-populate TOC from HTML headings, canonicalUrl, social card fallbacks, and altText if omitted.",
    },
    strictSeoCheck: {
      type: "boolean",
      default: false,
      description: "When true and status='published', blocks creation if SEO/AEO/GEO audit score < 70.",
    },
  },
};

export const updateBlogPostInputSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    id: {
      type: "string",
      pattern: objectIdPattern,
      description: "MongoDB ObjectId of the blog post to update (provide id or targetSlug).",
    },
    targetSlug: {
      type: "string",
      description: "Existing slug of the blog post to locate and update (alternative to id).",
    },
    allowSlugChange: {
      type: "boolean",
      default: false,
      description: "Must be true to change the slug of an already-published blog post.",
    },
    autoSyncToc: {
      type: "boolean",
      default: true,
      description: "When content is updated and tableOfContents is omitted, automatically re-extract TOC.",
    },
    strictSeoCheck: {
      type: "boolean",
      default: false,
      description: "When true and resulting status='published', blocks update if SEO/AEO/GEO audit score < 70.",
    },
    ...blogPostFieldsProperties,
  },
};
