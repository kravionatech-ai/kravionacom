import { SiteSettingModel } from "../../models/settings/siteSettings.model.js";
import {
  buildDefaultSeoBundle,
} from "../../data/defaultSiteSeoConfig.js";
import { revalidateFrontend } from "../../utils/revalidateFrontend.js";

const ALLOWED_KEYS = [
  "headerCode",
  "bodyCode",
  "footerCode",
  "robotsOverride",
  "llmsOverride",
  "aiTxtOverride",
  "adsTxtContent",
  "seoSettings",
  "sitemapSettings",
  "analyticsIntegrations",
];

const CANONICAL_KEY_MAP = Object.fromEntries(
  ALLOWED_KEYS.map((key) => [key.toLowerCase(), key]),
);

const BUNDLE_KEYS = [...ALLOWED_KEYS];

function resolveCanonicalKey(rawKey) {
  return CANONICAL_KEY_MAP[String(rawKey || "").trim().toLowerCase()] || null;
}

function buildKeyQueryFilter(keys) {
  const variants = new Set();
  keys.forEach((key) => {
    variants.add(key);
    variants.add(key.toLowerCase());
  });
  return { key: { $in: Array.from(variants) } };
}

function mergeObjectSetting(defaults, stored) {
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) {
    return defaults;
  }
  return { ...defaults, ...stored };
}

function mergeSeoBundleWithDefaults(docs = []) {
  const defaults = buildDefaultSeoBundle();
  const storedMap = {};
  const updatedAtByKey = {};

  docs.forEach((doc) => {
    const canonical = resolveCanonicalKey(doc.key);
    if (!canonical) return;
    storedMap[canonical] = doc.value;
    updatedAtByKey[canonical] = doc.updatedAt || null;
  });

  const merged = {
    robotsOverride:
      typeof storedMap.robotsOverride === "string"
        ? storedMap.robotsOverride
        : defaults.robotsOverride,
    llmsOverride:
      typeof storedMap.llmsOverride === "string"
        ? storedMap.llmsOverride
        : defaults.llmsOverride,
    aiTxtOverride:
      typeof storedMap.aiTxtOverride === "string"
        ? storedMap.aiTxtOverride
        : defaults.aiTxtOverride,
    adsTxtContent:
      typeof storedMap.adsTxtContent === "string"
        ? storedMap.adsTxtContent
        : defaults.adsTxtContent,
    seoSettings: mergeObjectSetting(defaults.seoSettings, storedMap.seoSettings),
    sitemapSettings: mergeObjectSetting(
      defaults.sitemapSettings,
      storedMap.sitemapSettings,
    ),
    analyticsIntegrations: mergeObjectSetting(
      defaults.analyticsIntegrations,
      storedMap.analyticsIntegrations,
    ),
    headerCode:
      typeof storedMap.headerCode === "string"
        ? storedMap.headerCode
        : defaults.headerCode,
    bodyCode:
      typeof storedMap.bodyCode === "string"
        ? storedMap.bodyCode
        : defaults.bodyCode,
    footerCode:
      typeof storedMap.footerCode === "string"
        ? storedMap.footerCode
        : defaults.footerCode,
  };

  return {
    merged,
    defaults,
    updatedAtByKey,
    storedKeys: Object.keys(storedMap),
  };
}

async function triggerFrontendSeoRevalidation() {
  try {
    await revalidateFrontend({
      paths: [
        "/",
        "/robots.txt",
        "/llms.txt",
        "/ai.txt",
        "/ads.txt",
        "/sitemap.xml",
        "/sitemap_index.xml",
        "/sitemap/pages.xml",
        "/sitemap/blog.xml",
        "/sitemap/news.xml",
        "/sitemap/services.xml",
      ],
      tags: ["site-settings", "code-injection"],
      revalidateSitemap: true,
    });
  } catch {
    // Non-blocking: settings save succeeds even if frontend revalidation is unreachable.
  }
}

// GET /public/settings/code-injection
export const getCodeInjection = async (req, res) => {
  try {
    const keys = ["headerCode", "bodyCode", "footerCode"];
    const settings = await SiteSettingModel.find(buildKeyQueryFilter(keys))
      .select("key value")
      .lean();

    const result = { headerCode: "", bodyCode: "", footerCode: "" };
    settings.forEach((s) => {
      const canonical = resolveCanonicalKey(s.key);
      if (canonical && canonical in result) {
        result[canonical] = s.value || "";
      }
    });

    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// GET /public/settings/seo
export const getPublicSeoSettings = async (req, res) => {
  try {
    const docs = await SiteSettingModel.find(buildKeyQueryFilter(BUNDLE_KEYS))
      .select("key value updatedAt")
      .lean();

    const { merged } = mergeSeoBundleWithDefaults(docs);
    const {
      googleSearchConsoleAccountEmail,
      googleAnalyticsAccountEmail,
      accountNotes,
      ...publicAnalytics
    } = merged.analyticsIntegrations;

    return res.status(200).json({
      success: true,
      data: {
        ...merged,
        analyticsIntegrations: publicAnalytics,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// GET /admin/settings/seo/bundle
export const getSeoBundle = async (req, res) => {
  try {
    const docs = await SiteSettingModel.find(buildKeyQueryFilter(BUNDLE_KEYS))
      .select("key value updatedAt")
      .lean();

    const { merged, defaults, updatedAtByKey, storedKeys } =
      mergeSeoBundleWithDefaults(docs);

    return res.status(200).json({
      success: true,
      data: {
        settings: merged,
        defaults,
        updatedAtByKey,
        storedKeys,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// PUT /admin/settings/seo/bundle
export const updateSeoBundle = async (req, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    if (user.role !== "super_admin") {
      return res.status(403).json({
        success: false,
        message: "Only super admin can update website SEO and integration settings",
      });
    }

    const payload = req.body?.settings && typeof req.body.settings === "object"
      ? req.body.settings
      : req.body;

    if (!payload || typeof payload !== "object") {
      return res.status(400).json({ success: false, message: "Invalid payload" });
    }

    const ops = [];
    for (const key of BUNDLE_KEYS) {
      if (!(key in payload)) continue;
      ops.push(
        SiteSettingModel.findOneAndUpdate(
          { key: key.toLowerCase() },
          { $set: { key: key.toLowerCase(), value: payload[key], updatedBy: user.id } },
          { new: true, upsert: true, runValidators: true },
        ),
      );
    }

    if (!ops.length) {
      return res.status(400).json({
        success: false,
        message: "No valid setting keys provided",
      });
    }

    await Promise.all(ops);
    await triggerFrontendSeoRevalidation();

    const docs = await SiteSettingModel.find(buildKeyQueryFilter(BUNDLE_KEYS))
      .select("key value updatedAt")
      .lean();
    const { merged, defaults, updatedAtByKey, storedKeys } =
      mergeSeoBundleWithDefaults(docs);

    return res.status(200).json({
      success: true,
      message: "SEO, crawlers, and analytics settings saved and synced",
      data: {
        settings: merged,
        defaults,
        updatedAtByKey,
        storedKeys,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// POST /admin/settings/seo/sync-defaults
export const syncSeoDefaults = async (req, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }
    if (user.role !== "super_admin") {
      return res.status(403).json({
        success: false,
        message: "Only super admin can sync SEO defaults",
      });
    }

    const overwrite = Boolean(req.body?.overwrite);
    const defaults = buildDefaultSeoBundle();
    const existingDocs = await SiteSettingModel.find(buildKeyQueryFilter(BUNDLE_KEYS))
      .select("key")
      .lean();
    const existingCanonical = new Set(
      existingDocs.map((doc) => resolveCanonicalKey(doc.key)).filter(Boolean),
    );

    const ops = [];
    for (const key of BUNDLE_KEYS) {
      if (!overwrite && existingCanonical.has(key)) continue;
      ops.push(
        SiteSettingModel.findOneAndUpdate(
          { key: key.toLowerCase() },
          { $set: { key: key.toLowerCase(), value: defaults[key], updatedBy: user.id } },
          { new: true, upsert: true, runValidators: true },
        ),
      );
    }

    if (ops.length) {
      await Promise.all(ops);
    }
    await triggerFrontendSeoRevalidation();

    const docs = await SiteSettingModel.find(buildKeyQueryFilter(BUNDLE_KEYS))
      .select("key value updatedAt")
      .lean();
    const bundle = mergeSeoBundleWithDefaults(docs);

    return res.status(200).json({
      success: true,
      message: overwrite
        ? "All SEO & integration defaults overwritten from live config"
        : `Synced ${ops.length} missing setting key(s) from live site config`,
      data: {
        syncedCount: ops.length,
        settings: bundle.merged,
        defaults: bundle.defaults,
        updatedAtByKey: bundle.updatedAtByKey,
        storedKeys: bundle.storedKeys,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// GET /admin/settings/:key
export const getSetting = async (req, res) => {
  try {
    const canonical = resolveCanonicalKey(req.params.key);
    if (!canonical) {
      return res.status(400).json({ success: false, message: "Invalid setting key" });
    }

    const setting = await SiteSettingModel.findOne(buildKeyQueryFilter([canonical]))
      .select("key value updatedAt")
      .lean();
    return res.status(200).json({
      success: true,
      data: {
        key: canonical,
        value: setting?.value ?? null,
        updatedAt: setting?.updatedAt ?? null,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// PUT /admin/settings/:key
export const updateSetting = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (user.role !== "super_admin") {
      return res.status(403).json({ success: false, message: "Only super admin can update settings" });
    }

    const canonical = resolveCanonicalKey(req.params.key);
    if (!canonical) {
      return res.status(400).json({ success: false, message: "Invalid setting key" });
    }

    const { value } = req.body;
    const setting = await SiteSettingModel.findOneAndUpdate(
      { key: canonical.toLowerCase() },
      { $set: { key: canonical.toLowerCase(), value, updatedBy: user.id } },
      { new: true, upsert: true, runValidators: true },
    ).select("key value updatedAt");

    await triggerFrontendSeoRevalidation();

    return res.status(200).json({
      success: true,
      message: "Setting updated",
      data: { ...setting.toObject(), key: canonical },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};