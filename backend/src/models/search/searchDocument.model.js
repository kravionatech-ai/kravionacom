import mongoose from "mongoose";

const { Schema, model } = mongoose;

const indexedFaqSchema = new Schema(
  {
    question: { type: String, trim: true, maxlength: 300 },
    answer: { type: String, trim: true, maxlength: 1200 },
  },
  { _id: false },
);

const searchDocumentSchema = new Schema(
  {
    docId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    sourceType: {
      type: String,
      required: true,
      enum: [
        "service",
        "service-hub",
        "article",
        "news",
        "case-study",
        "solution",
        "page",
        "category",
        "faq",
        "career",
        "team",
        "resource",
      ],
      index: true,
    },
    contentGroup: {
      type: String,
      required: true,
      enum: ["services", "articles", "case-studies", "pages", "resources"],
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 260,
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 600,
    },
    snippetBody: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1200,
    },
    body: {
      type: String,
      default: "",
      trim: true,
      maxlength: 8000,
    },
    category: {
      type: String,
      default: "General",
      trim: true,
      index: true,
    },
    url: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    thumbnail: {
      type: String,
      default: "",
      trim: true,
    },
    keywords: [{ type: String, trim: true }],
    synonyms: [{ type: String, trim: true }],
    faqs: { type: [indexedFaqSchema], default: [] },
    faqsText: {
      type: String,
      default: "",
      trim: true,
      maxlength: 4000,
    },
    embedding: {
      type: [Number],
      default: [],
    },
    embeddingSource: {
      type: String,
      default: "local-semantic-v1",
      trim: true,
    },
    popularityScore: {
      type: Number,
      default: 50,
    },
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
    isPublic: {
      type: Boolean,
      default: true,
      index: true,
    },
    publishedAt: {
      type: Date,
      default: Date.now,
    },
    lastIndexedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

searchDocumentSchema.index({ isPublished: 1, isPublic: 1, contentGroup: 1 });
searchDocumentSchema.index({ sourceType: 1, isPublished: 1, popularityScore: -1 });
searchDocumentSchema.index(
  {
    title: "text",
    keywords: "text",
    synonyms: "text",
    category: "text",
    description: "text",
    faqsText: "text",
    body: "text",
  },
  {
    weights: {
      title: 10,
      keywords: 8,
      synonyms: 6,
      category: 5,
      description: 4,
      faqsText: 3,
      body: 1,
    },
    name: "KravionaSearchTextIndex",
  },
);

export const SearchDocument =
  mongoose.models.SearchDocument || model("SearchDocument", searchDocumentSchema);
