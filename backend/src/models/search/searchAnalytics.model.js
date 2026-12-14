import mongoose from "mongoose";

const { Schema, model } = mongoose;

// Privacy-safe search analytics schema (stores zero PII / no IPs / no user identifiers)
const searchAnalyticsSchema = new Schema(
  {
    eventType: {
      type: String,
      required: true,
      enum: ["search", "click", "no_useful_result"],
      default: "search",
      index: true,
    },
    query: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    normalizedQuery: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 200,
      index: true,
    },
    intent: {
      type: String,
      default: "general",
      trim: true,
      maxlength: 80,
      index: true,
    },
    totalResults: {
      type: Number,
      default: 0,
    },
    exactMatchCount: {
      type: Number,
      default: 0,
    },
    zeroExactMatch: {
      type: Boolean,
      default: false,
      index: true,
    },
    fallbackUsed: {
      type: Boolean,
      default: false,
      index: true,
    },
    fallbackLevel: {
      type: Number,
      default: 0,
    },
    noUsefulResult: {
      type: Boolean,
      default: false,
      index: true,
    },
    clickedUrl: {
      type: String,
      default: "",
      trim: true,
      maxlength: 300,
    },
    clickedTitle: {
      type: String,
      default: "",
      trim: true,
      maxlength: 240,
    },
    clickedType: {
      type: String,
      default: "",
      trim: true,
      maxlength: 60,
    },
    clickedPosition: {
      type: Number,
      default: 0,
    },
    responseTimeMs: {
      type: Number,
      default: 0,
    },
    searchEngineMode: {
      type: String,
      default: "hybrid",
      trim: true,
      maxlength: 60,
    },
  },
  { timestamps: true },
);

searchAnalyticsSchema.index({ normalizedQuery: 1, createdAt: -1 });
searchAnalyticsSchema.index({ eventType: 1, createdAt: -1 });
searchAnalyticsSchema.index({ zeroExactMatch: 1, createdAt: -1 });
searchAnalyticsSchema.index({ fallbackUsed: 1, createdAt: -1 });
searchAnalyticsSchema.index({ noUsefulResult: 1, createdAt: -1 });

export const SearchAnalytics =
  mongoose.models.SearchAnalytics || model("SearchAnalytics", searchAnalyticsSchema);
