import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

import { discoverTopKeyword } from "./keywordDiscovery.js";
import { auditCannibalizationAndGaps } from "./cannibalizationGuard.js";
import { generateArticleDraft } from "./contentGenerator.js";
import { humanizeAndRefineEditorial } from "./editorialHumanizer.js";
import { scoreArticleSeoAndGeo } from "./seoGeoScorer.js";
import { verifyOriginalityAndAiScore } from "./plagiarismAiDetector.js";
import { orchestrateFeaturedImage } from "./imageOrchestrator.js";
import { publishArticleToDatabase } from "./databasePublisher.js";
import { recordAutomationRun } from "./reportingService.js";
import AUTOMATION_CONFIG from "./config.js";

const MONGO_URI = process.env.MONGO_URI;

/**
 * Executes a full end-to-end autonomous publishing cycle for Kraviona.
 * Can be run in dry-run mode or live database publish mode.
 */
export async function runAutonomousContentPipeline({ dryRun = false, forceKeyword = null } = {}) {

  // 1. Ensure DB Connection
  if (mongoose.connection.readyState !== 1) {
    await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  }

  // 2. Phase 2: Automatic Keyword Discovery
  const keywordObj = await discoverTopKeyword({ forceKeyword, dryRun });

  // 3. Phase 3: Content Gap & Cannibalization Analysis
  const gapAudit = await auditCannibalizationAndGaps(keywordObj.keyword);
  
  if (!gapAudit.isSafeToPublish) {
    console.warn("⚠️ Cannibalization conflict detected with existing posts:", gapAudit.conflictingPosts);
    throw new Error(`Target keyword "${keywordObj.keyword}" conflicts with existing published content.`);
  }

  // 4. Phase 4: Content Generation
  let draft = generateArticleDraft({
    keywordObj,
    suggestedServices: gapAudit.suggestedInternalLinks
  });

  // 5. Phase 5: Claude AI / Editorial Refinement & Humanization
  draft = await humanizeAndRefineEditorial(draft);

  // 6. Phase 9: Automatic Image Generation
  const featuredImage = await orchestrateFeaturedImage({
    title: draft.title,
    slug: draft.slug,
    category: keywordObj.cluster,
    keyword: keywordObj.keyword
  });

  // 7. Phase 7: SEO & GEO Quality Scoring
  const seoResult = scoreArticleSeoAndGeo(draft, {
    targetKeyword: keywordObj.keyword,
    featuredImage
  });

  if (!seoResult.passed) {
    throw new Error(`Article failed quality scoring threshold (Scored ${seoResult.totalScore}, required >= ${AUTOMATION_CONFIG.minSeoScore})`);
  }

  // 8. Phase 8: Plagiarism & AI Detection Verification
  const originalityResult = await verifyOriginalityAndAiScore(draft.content);

  // 9. Phase 10: Database Publishing
  let publishResult = null;
  if (!dryRun) {
    publishResult = await publishArticleToDatabase({
      article: draft,
      featuredImage,
      seoResult,
      originalityResult
    });
  } else {
    publishResult = {
      canonicalUrl: `${AUTOMATION_CONFIG.siteUrl}/technical-seo/${draft.slug}`,
      post: { _id: "DRY-RUN-SIMULATED-ID" }
    };
  }

  // 10. Phase 12: Monitoring & Audit Reporting
  recordAutomationRun({
    articleTitle: draft.title,
    targetKeyword: keywordObj.keyword,
    secondaryKeywords: draft.focusKeywords,
    searchIntent: keywordObj.intent,
    wordCount: draft.wordCount,
    readingTimeMinutes: draft.readingTimeMinutes,
    seoScore: seoResult.totalScore,
    geoScore: seoResult.breakdown.geoReadinessScore,
    plagiarismResult: originalityResult.plagiarismPercent,
    zeroGptResult: originalityResult.aiDetectionPercent,
    featuredImageUrl: featuredImage.url,
    imageAltText: featuredImage.altText,
    databaseRecordId: publishResult.post._id?.toString(),
    publicationStatus: dryRun ? "SIMULATED_SUCCESS" : "PUBLISHED_LIVE",
    canonicalUrl: publishResult.canonicalUrl,
    qualityGatePassed: true,
    errorsOrSkippedChecks: []
  });


  await mongoose.disconnect();

  return {
    success: true,
    keyword: keywordObj.keyword,
    title: draft.title,
    slug: draft.slug,
    canonicalUrl: publishResult.canonicalUrl,
    seoScore: seoResult.totalScore,
    databaseId: publishResult.post._id?.toString(),
    wordCount: draft.wordCount
  };
}
