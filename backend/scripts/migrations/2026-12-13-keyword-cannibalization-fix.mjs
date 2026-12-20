/**
 * Controlled SEO & Keyword Cannibalization Migration (Backup + Dry-Run + Apply + Rollback)
 *
 * Usage (from backend/):
 *   node scripts/migrations/2026-12-13-keyword-cannibalization-fix.mjs --dry-run
 *   node scripts/migrations/2026-12-13-keyword-cannibalization-fix.mjs --apply
 *   node scripts/migrations/2026-12-13-keyword-cannibalization-fix.mjs --rollback scripts/backups/<file>.json
 */
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { Page } from "../../src/models/pages/page.model.js";
import { Service } from "../../src/models/services/service.model.js";
import { CategoryModel } from "../../src/models/blog/category.model.js";
import { PostModel } from "../../src/models/blog/post.model.js";
import { SiteSettingModel } from "../../src/models/settings/siteSettings.model.js";
import { seedServicesData } from "../../src/data/seedServicesData.js";

const APPLY = process.argv.includes("--apply");
const ROLLBACK_IDX = process.argv.indexOf("--rollback");
const ROLLBACK_FILE = ROLLBACK_IDX !== -1 ? process.argv[ROLLBACK_IDX + 1] : null;

const PAGE_UPDATES = {
  home: {
    "seo.metaTitle": "AI Software Development Company in Delhi NCR | Kraviona",
    "seo.metaDescription": "Kraviona is an AI software development company in Delhi NCR & Noida delivering custom software, AI agents, and SaaS solutions in India.",
    "seo.primaryKeyword": "AI software development company in Delhi NCR",
    "seo.secondaryKeywords": ["web development agency in Noida", "AI and SaaS solutions India", "custom software development company Delhi"],
    "seo.canonicalUrl": "https://www.kraviona.com",
  },
  about: {
    "seo.metaTitle": "About Kraviona | AI-First Technology Company",
    "seo.primaryKeyword": "about Kraviona",
    "seo.secondaryKeywords": ["AI-first technology company", "Kraviona software company"],
    "seo.canonicalUrl": "https://www.kraviona.com/about",
  },
  contact: {
    "seo.metaTitle": "Contact Kraviona | Hire AI Development Team",
    "seo.primaryKeyword": "contact Kraviona",
    "seo.secondaryKeywords": ["hire AI development team", "get a software project quote"],
    "seo.canonicalUrl": "https://www.kraviona.com/contact",
  },
};

const CATEGORY_UPDATES = {
  "mern-stack": {
    metaTitle: "MERN Stack Tutorials & Projects | Kraviona",
    metaDescription: "Learn MERN stack with step-by-step tutorials, MERN stack projects, and full-stack developer guides using MongoDB, Express, React, and Node.js.",
  },
  "technical-seo": {
    metaTitle: "Technical SEO Guide, Tips & Best Practices | Kraviona",
    metaDescription: "Read our technical SEO guide for practical tips and best practices on crawl budget, Core Web Vitals, indexing, canonicals, and schema markup.",
  },
  "web-performance": {
    metaTitle: "Web Performance Optimization Guide & Best Practices | Kraviona",
    metaDescription: "Web performance optimization guide covering Core Web Vitals, caching, bundle splitting, and web performance best practices.",
  },
  "ai-and-automation": {
    metaTitle: "AI & Automation Articles & Guides | Kraviona",
    metaDescription: "Explore AI and automation articles, practical AI automation guides, n8n workflows, and enterprise implementation blueprints.",
  },
};

const POST_UPDATES = {
  "ai-automation-agency-india": {
    metaTitle: "AI Automation Agency India: 2026 Buyer Guide | Kraviona",
    metaDescription: "Evaluating an AI automation agency in India? Compare capabilities, implementation models, ROI metrics, and vendor selection criteria.",
    focusKeywords: ["AI automation agency India", "AI automation company in India"],
    canonicalUrl: "https://www.kraviona.com/ai-and-automation/ai-automation-agency-india",
  },
  "n8n-automation-agency-india": {
    metaTitle: "n8n Automation Agency India: Workflow Guide | Kraviona",
    metaDescription: "How Indian businesses use n8n workflow automation with CRM, WhatsApp, and AI integrations—architecture, costs, and implementation guide.",
    focusKeywords: ["n8n automation agency India", "n8n workflow automation"],
    canonicalUrl: "https://www.kraviona.com/ai-and-automation/n8n-automation-agency-india",
  },
  "ai-workflow-automation-for-businesses": {
    metaTitle: "AI Workflow Automation for Businesses: Guide | Kraviona",
    metaDescription: "Complete 2026 guide to AI workflow automation for businesses—use cases, architecture patterns, and step-by-step rollout checklist.",
    focusKeywords: ["AI workflow automation for businesses", "workflow automation guide 2026"],
    canonicalUrl: "https://www.kraviona.com/ai-and-automation/ai-workflow-automation-for-businesses",
  },
  "ai-chatbot-development-company-india": {
    metaTitle: "AI Chatbot Development Company India: Buyer Guide | Kraviona",
    metaDescription: "Technical buyer's guide to choosing an AI chatbot development company in India—RAG architecture, security, pricing, and evaluation checklist.",
    focusKeywords: ["AI chatbot development company India", "chatbot company buyer guide"],
    canonicalUrl: "https://www.kraviona.com/ai-and-automation/ai-chatbot-development-company-india",
  },
  "hire-mern-stack-developer-india": {
    metaTitle: "Hire MERN Stack Developer India: Hiring & Cost Guide",
    metaDescription: "Complete MERN developer hiring guide and MERN developer cost in India—vetting checklist, freelance vs agency comparison, and rates.",
    focusKeywords: ["hire MERN stack developer India", "MERN developer hiring guide", "MERN developer cost India"],
    canonicalUrl: "https://www.kraviona.com/mern-stack/hire-mern-stack-developer-india",
  },
  "vibe-coding-kya-hai-2026-guide-india": {
    metaTitle: "What Is Vibe Coding? Build Apps Without Code (2026 Guide)",
    focusKeywords: ["what is vibe coding", "vibe coding kya hai", "build apps without code"],
    canonicalUrl: "https://www.kraviona.com/ai-news/vibe-coding-kya-hai-2026-guide-india",
  },
  "10-benefits-of-artificial-intelligence-essay": {
    metaTitle: "10 Benefits of Artificial Intelligence in 2026 | Kraviona",
    focusKeywords: ["10 benefits of artificial intelligence", "positive impact of AI"],
    canonicalUrl: "https://www.kraviona.com/ai-and-automation/10-benefits-of-artificial-intelligence-essay",
  },
  "benefits-of-artificial-intelligence-in-business": {
    metaTitle: "Benefits of AI in Business: Real ROI & Use Cases | Kraviona",
    focusKeywords: ["benefits of AI in business", "artificial intelligence business use cases"],
    canonicalUrl: "https://www.kraviona.com/ai-and-automation/benefits-of-artificial-intelligence-in-business",
  },
};
function directMongoUri(uri) {
  if (!uri || !uri.startsWith("mongodb+srv://")) return uri;
  const hosts = [
    "ac-i9uvc7d-shard-00-00.c9i8wkl.mongodb.net:27017",
    "ac-i9uvc7d-shard-00-01.c9i8wkl.mongodb.net:27017",
    "ac-i9uvc7d-shard-00-02.c9i8wkl.mongodb.net:27017",
  ].join(",");
  return uri
    .replace("mongodb+srv://", "mongodb://")
    .replace(/\/\/([^@]+@)[^/]+\//, `//$1${hosts}/`)
    .replace(/\?.*$/, "?ssl=true&authSource=admin&replicaSet=atlas-yphon3-shard-0&retryWrites=true&w=majority");
}

async function connectMongo() {
  const options = { dbName: process.env.DB_NAME || undefined, serverSelectionTimeoutMS: 8000 };
  try {
    await mongoose.connect(process.env.MONGO_URI, options);
  } catch (error) {
    if (error?.code !== "ECONNREFUSED") throw error;
    await mongoose.connect(directMongoUri(process.env.MONGO_URI), { ...options, serverSelectionTimeoutMS: 20000 });
  }
}

async function runRollback(filePath) {
  const resolved = path.resolve(process.cwd(), filePath);
  const snapshot = JSON.parse(fs.readFileSync(resolved, "utf8"));
  for (const p of snapshot.pages || []) {
    await Page.updateOne({ _id: p._id }, { $set: { seo: p.seo } });
  }
  for (const s of snapshot.services || []) {
    await Service.updateOne({ _id: s._id }, { $set: { seo: s.seo } });
  }
  for (const c of snapshot.categories || []) {
    await CategoryModel.updateOne({ _id: c._id }, { $set: { metaTitle: c.metaTitle, metaDescription: c.metaDescription } });
  }
  for (const post of snapshot.posts || []) {
    await PostModel.updateOne(
      { _id: post._id },
      { $set: { metaTitle: post.metaTitle, metaDescription: post.metaDescription, focusKeywords: post.focusKeywords, canonicalUrl: post.canonicalUrl } }
    );
  }
  if (snapshot.siteSettings) {
    await SiteSettingModel.updateOne({ _id: snapshot.siteSettings._id }, { $set: { robotsOverride: snapshot.siteSettings.robotsOverride } });
  }
  console.log("Rollback completed from:", resolved);
}

async function main() {
  await connectMongo();

  if (ROLLBACK_FILE) {
    await runRollback(ROLLBACK_FILE);
    await mongoose.disconnect();
    return;
  }

  const backupDir = path.resolve(process.cwd(), "scripts/backups");
  if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });

  const pages = await Page.find({ slug: { $in: Object.keys(PAGE_UPDATES) } }).select("_id slug seo").lean();
  const services = await Service.find({ slug: { $in: seedServicesData.map((s) => s.slug) } }).select("_id slug seo").lean();
  const categories = await CategoryModel.find({ slug: { $in: Object.keys(CATEGORY_UPDATES) } }).select("_id slug metaTitle metaDescription").lean();
  const posts = await PostModel.find({ slug: { $in: Object.keys(POST_UPDATES) } }).select("_id slug metaTitle metaDescription focusKeywords canonicalUrl").lean();
  const siteSettings = await SiteSettingModel.findOne({}).select("_id robotsOverride").lean();

  const backupPath = path.join(backupDir, `seo-backup-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  if (APPLY) {
    fs.writeFileSync(backupPath, JSON.stringify({ pages, services, categories, posts, siteSettings }, null, 2));
    console.log("Pre-migration backup saved to:", backupPath);
  }

  console.log(APPLY ? "=== APPLYING CONTROLLED SEO MIGRATION ===" : "=== DRY RUN (NO DB WRITES) ===");

  for (const p of pages) {
    const upd = PAGE_UPDATES[p.slug];
    console.log(`[PAGE] /${p.slug}: "${p.seo?.metaTitle || ""}" -> "${upd["seo.metaTitle"]}"`);
    if (APPLY) await Page.updateOne({ _id: p._id }, { $set: upd });
  }

  for (const s of services) {
    const seed = seedServicesData.find((item) => item.slug === s.slug);
    if (!seed?.seo) continue;
    console.log(`[SERVICE] /services/${s.slug}: "${s.seo?.metaTitle || ""}" -> "${seed.seo.metaTitle}"`);
    if (APPLY) {
      await Service.updateOne(
        { _id: s._id },
        {
          $set: {
            "seo.metaTitle": seed.seo.metaTitle,
            "seo.metaDescription": seed.seo.metaDescription,
            "seo.primaryKeyword": seed.seo.primaryKeyword,
            "seo.secondaryKeywords": seed.seo.secondaryKeywords,
            "seo.keywords": seed.seo.keywords,
            "seo.canonicalUrl": `https://www.kraviona.com/services/${s.slug}`,
          },
        }
      );
    }
  }

  for (const c of categories) {
    const upd = CATEGORY_UPDATES[c.slug];
    console.log(`[CATEGORY] /category/${c.slug}: "${c.metaTitle || ""}" -> "${upd.metaTitle}"`);
    if (APPLY) await CategoryModel.updateOne({ _id: c._id }, { $set: upd });
  }

  for (const post of posts) {
    const upd = POST_UPDATES[post.slug];
    console.log(`[POST] ${post.slug}: metaTitle="${post.metaTitle || ""}" -> "${upd.metaTitle}"`);
    if (APPLY) await PostModel.updateOne({ _id: post._id }, { $set: upd });
  }

  if (siteSettings?.robotsOverride && siteSettings.robotsOverride.includes("https://kraviona.com")) {
    const fixedRobots = siteSettings.robotsOverride.replace(/https?:\/\/kraviona\.com/gi, "https://www.kraviona.com");
    console.log("[SETTINGS] robotsOverride normalized from kraviona.com -> www.kraviona.com");
    if (APPLY) await SiteSettingModel.updateOne({ _id: siteSettings._id }, { $set: { robotsOverride: fixedRobots } });
  }

  await mongoose.disconnect();
  console.log(APPLY ? "Migration applied successfully." : "Dry run complete. Re-run with --apply after approval.");
}

main().catch(async (err) => {
  console.error("Migration error:", err?.message || err);
  try { await mongoose.disconnect(); } catch (error) { console.error(error.message); }
  process.exit(1);
});
