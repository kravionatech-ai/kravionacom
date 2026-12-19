"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  DatabaseZap,
  ExternalLink,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import { toast } from "react-toastify";
import Frame from "@/components/admin/Frame/Frame";
import { apiRequest } from "@/components/admin/api";
import {
  Button,
  ErrorState,
  Field,
  Input,
  PageHeader,
  Panel,
  Select,
  SkeletonBlock,
  StatusBadge,
  StickySaveBar,
  Textarea,
} from "@/components/admin/ui";

const SITE_URL = "https://www.kraviona.com";

const TABS = [
  { id: "accounts", label: "Search & Analytics" },
  { id: "robots", label: "Robots.txt" },
  { id: "ai", label: "LLMs.txt & AI.txt" },
  { id: "sitemaps", label: "XML Sitemaps" },
  { id: "meta", label: "SEO Defaults, Ads & Code" },
];

function linesToArray(text = "") {
  return String(text || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function arrayToLines(arr = []) {
  return Array.isArray(arr) ? arr.join("\n") : "";
}

function customUrlsToText(items = []) {
  if (!Array.isArray(items)) return "";
  return items
    .map((item) => {
      if (typeof item === "string") return item;
      if (!item?.url) return "";
      const parts = [item.url];
      if (item.changeFrequency) parts.push(item.changeFrequency);
      if (item.priority !== undefined) parts.push(String(item.priority));
      return parts.join(" | ");
    })
    .filter(Boolean)
    .join("\n");
}

function textToCustomUrls(text = "") {
  return linesToArray(text).map((line) => {
    const [urlRaw, freqRaw, prioRaw] = line.split("|").map((part) => part.trim());
    if (!freqRaw && !prioRaw) return urlRaw;
    const entry = { url: urlRaw };
    if (freqRaw) entry.changeFrequency = freqRaw;
    if (prioRaw && !Number.isNaN(Number(prioRaw))) {
      entry.priority = Number(prioRaw);
    }
    return entry;
  });
}

function SwitchRow({ label, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] px-3.5 py-2.5">
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-[#17211F]">{label}</p>
        {description && (
          <p className="mt-0.5 text-[12px] text-[#5C6865]">{description}</p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        aria-pressed={Boolean(checked)}
        aria-label={label}
        className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors ${
          checked
            ? "border-[#0F5E63] bg-[#0F5E63]"
            : "border-[#CFD5D2] bg-[#E4E7E5]"
        }`}
      >
        <span
          className={`absolute left-[3px] top-[3px] h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

function LiveEndpointLink({ path }) {
  return (
    <a
      href={`${SITE_URL}${path}`}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] px-2.5 py-1 font-mono text-[12px] text-[#0F5E63] transition-colors hover:border-[#0F5E63] hover:bg-[#EBF4F4]"
    >
      <span>{path}</span>
      <ExternalLink size={12} />
    </a>
  );
}

export default function SeoSettingsPage() {
  const [activeTab, setActiveTab] = useState("accounts");
  const [form, setForm] = useState(null);
  const [saved, setSaved] = useState(null);
  const [defaults, setDefaults] = useState(null);
  const [storedKeys, setStoredKeys] = useState([]);
  const [excludedSlugsText, setExcludedSlugsText] = useState("");
  const [excludedPathsText, setExcludedPathsText] = useState("");
  const [customUrlsText, setCustomUrlsText] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncingDefaults, setSyncingDefaults] = useState(false);
  const [error, setError] = useState("");

  const applyBundle = useCallback((bundle) => {
    const settings = bundle?.settings || null;
    if (!settings) return;
    setForm(settings);
    setSaved(settings);
    setDefaults(bundle?.defaults || null);
    setStoredKeys(Array.isArray(bundle?.storedKeys) ? bundle.storedKeys : []);
    setExcludedSlugsText(arrayToLines(settings.sitemapSettings?.excludedSlugs));
    setExcludedPathsText(arrayToLines(settings.sitemapSettings?.excludedPaths));
    setCustomUrlsText(customUrlsToText(settings.sitemapSettings?.customUrls));
  }, []);

  const loadBundle = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest("/admin/settings/seo/bundle", { fresh: true });
      applyBundle(res.data);
    } catch (err) {
      setError(err.message || "Failed to load SEO and analytics configuration.");
    } finally {
      setLoading(false);
    }
  }, [applyBundle]);

  useEffect(() => {
    const timer = window.setTimeout(loadBundle, 0);
    return () => window.clearTimeout(timer);
  }, [loadBundle]);

  const draftPayload = useMemo(() => {
    if (!form) return null;
    return {
      ...form,
      sitemapSettings: {
        ...form.sitemapSettings,
        excludedSlugs: linesToArray(excludedSlugsText),
        excludedPaths: linesToArray(excludedPathsText),
        customUrls: textToCustomUrls(customUrlsText),
      },
    };
  }, [form, excludedSlugsText, excludedPathsText, customUrlsText]);

  const dirty = useMemo(() => {
    if (!draftPayload || !saved) return false;
    return JSON.stringify(draftPayload) !== JSON.stringify(saved);
  }, [draftPayload, saved]);

  const updateRoot = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const updateNested = (section, key, value) => {
    setForm((prev) => ({
      ...prev,
      [section]: {
        ...(prev?.[section] || {}),
        [key]: value,
      },
    }));
  };

  const handleSave = async () => {
    if (!draftPayload) return;
    setSaving(true);
    try {
      const res = await apiRequest("/admin/settings/seo/bundle", {
        method: "PUT",
        body: JSON.stringify({ settings: draftPayload }),
      });
      applyBundle(res.data);
      const reval = res?.data?.revalidation;
      if (reval && reval.success === false) {
        toast.warning(
          `Saved to database, but live cache sync warned: ${reval.error || "Frontend revalidation failed"}`,
        );
      } else {
        toast.success("SEO, crawler files, and analytics synced to database & live site.");
      }
    } catch (err) {
      toast.error(err.message || "Failed to save SEO settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    if (!saved) return;
    setForm(saved);
    setExcludedSlugsText(arrayToLines(saved.sitemapSettings?.excludedSlugs));
    setExcludedPathsText(arrayToLines(saved.sitemapSettings?.excludedPaths));
    setCustomUrlsText(customUrlsToText(saved.sitemapSettings?.customUrls));
  };

  const handleSyncDefaultsToDb = async () => {
    setSyncingDefaults(true);
    try {
      const res = await apiRequest("/admin/settings/seo/sync-defaults", {
        method: "POST",
        body: JSON.stringify({ overwrite: false }),
      });
      applyBundle(res.data);
      const reval = res?.data?.revalidation;
      if (reval && reval.success === false) {
        toast.warning(
          `${res.message || "Synced to DB"}, but live cache sync warned: ${reval.error || "Frontend revalidation failed"}`,
        );
      } else {
        toast.success(res.message || "Live website defaults synced to MongoDB.");
      }
    } catch (err) {
      toast.error(err.message || "Failed to sync defaults.");
    } finally {
      setSyncingDefaults(false);
    }
  };
  const resetKeyToDefault = (key) => {
    if (!defaults) return;
    if (key === "sitemapSettings") {
      updateRoot("sitemapSettings", defaults.sitemapSettings);
      setExcludedSlugsText(arrayToLines(defaults.sitemapSettings?.excludedSlugs));
      setExcludedPathsText(arrayToLines(defaults.sitemapSettings?.excludedPaths));
      setCustomUrlsText(customUrlsToText(defaults.sitemapSettings?.customUrls));
      return;
    }
    updateRoot(key, defaults[key]);
  };

  return (
    <Frame>
      <PageHeader
        title="SEO, Crawlers & Analytics"
        description="Manage live robots.txt, llms.txt, ai.txt, XML sitemaps, webmaster verification, and tracking accounts."
        meta={
          <StatusBadge
            variant={storedKeys.length >= 10 ? "success" : "info"}
            label={`${storedKeys.length}/10 in DB`}
            dot
          />
        }
        actions={
          <>
            <Button
              variant="secondary"
              onClick={handleSyncDefaultsToDb}
              disabled={loading || syncingDefaults}
            >
              <DatabaseZap size={14} />
              <span>{syncingDefaults ? "Syncing..." : "Sync live defaults to DB"}</span>
            </Button>
            <Button variant="secondary" onClick={loadBundle} disabled={loading}>
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              <span>Refresh</span>
            </Button>
          </>
        }
        toolbar={
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 rounded-[6px] border border-[#E4E7E5] bg-white p-0.5">
              {TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-[4px] px-3 py-1.5 text-[12px] font-medium transition-colors ${
                      active
                        ? "bg-[#EBF4F4] text-[#0F5E63]"
                        : "text-[#5C6865] hover:bg-[#F7F8F7] hover:text-[#17211F]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="hidden items-center gap-1.5 xl:flex">
              <LiveEndpointLink path="/robots.txt" />
              <LiveEndpointLink path="/sitemap.xml" />
              <LiveEndpointLink path="/llms.txt" />
              <LiveEndpointLink path="/ai.txt" />
              <LiveEndpointLink path="/ads.txt" />
            </div>
          </div>
        }
      />

      <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-5 pb-24 sm:px-6">
        {loading && !form ? (
          <div className="space-y-4">
            <SkeletonBlock className="h-44 w-full" />
            <SkeletonBlock className="h-64 w-full" />
          </div>
        ) : error ? (
          <ErrorState
            title="Unable to load website SEO settings"
            message={error}
            onRetry={loadBundle}
            retrying={loading}
          />
        ) : form ? (
          <>
            {activeTab === "accounts" && (
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                <div className="space-y-5 xl:col-span-7">
                  <Panel
                    title="Google Search & Webmaster Verification"
                    description="Meta verification tokens injected into public website <head> and used for search console ownership."
                    bodyClassName="p-4 sm:p-5 space-y-4"
                  >
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field
                        label="Google Search Console Verification Token"
                        hint="Outputs <meta name='google-site-verification' ... />"
                      >
                        <Input
                          value={form.analyticsIntegrations?.googleSearchConsoleVerification || ""}
                          onChange={(e) =>
                            updateNested("analyticsIntegrations", "googleSearchConsoleVerification", e.target.value)
                          }
                          placeholder="yYmrp2HizDB-..."
                          className="font-mono text-[13px]"
                        />
                      </Field>
                      <Field label="GSC Property URL">
                        <Input
                          value={form.analyticsIntegrations?.googleSearchConsolePropertyUrl || ""}
                          onChange={(e) =>
                            updateNested("analyticsIntegrations", "googleSearchConsolePropertyUrl", e.target.value)
                          }
                          placeholder="https://www.kraviona.com"
                        />
                      </Field>
                      <Field label="GSC Owner / Account Email (Internal only)" hint="Stored privately in DB; never exposed publicly.">
                        <Input
                          type="email"
                          value={form.analyticsIntegrations?.googleSearchConsoleAccountEmail || ""}
                          onChange={(e) =>
                            updateNested("analyticsIntegrations", "googleSearchConsoleAccountEmail", e.target.value)
                          }
                          placeholder="seo@kraviona.com"
                        />
                      </Field>
                      <Field label="Bing Webmaster Verification (msvalidate.01)">
                        <Input
                          value={form.analyticsIntegrations?.bingSiteVerification || ""}
                          onChange={(e) =>
                            updateNested("analyticsIntegrations", "bingSiteVerification", e.target.value)
                          }
                          placeholder="Optional Bing token"
                          className="font-mono text-[13px]"
                        />
                      </Field>
                      <Field label="Yandex Verification Code">
                        <Input
                          value={form.analyticsIntegrations?.yandexVerification || ""}
                          onChange={(e) =>
                            updateNested("analyticsIntegrations", "yandexVerification", e.target.value)
                          }
                          placeholder="Optional Yandex code"
                          className="font-mono text-[13px]"
                        />
                      </Field>
                    </div>
                  </Panel>

                  <Panel
                    title="Analytics, Tag Manager & Monetization"
                    description="Live tracking containers, GA4 property details, AdSense publisher ID, and Google News Reader Revenue."
                    bodyClassName="p-4 sm:p-5 space-y-4"
                  >
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field label="Google Analytics 4 Measurement ID">
                        <Input
                          value={form.analyticsIntegrations?.googleAnalyticsId || ""}
                          onChange={(e) =>
                            updateNested("analyticsIntegrations", "googleAnalyticsId", e.target.value)
                          }
                          placeholder="G-XXXXXXXXXX"
                          className="font-mono text-[13px]"
                        />
                      </Field>
                      <Field label="GA4 Property Label">
                        <Input
                          value={form.analyticsIntegrations?.googleAnalyticsPropertyName || ""}
                          onChange={(e) =>
                            updateNested("analyticsIntegrations", "googleAnalyticsPropertyName", e.target.value)
                          }
                          placeholder="Kraviona Live (GA4)"
                        />
                      </Field>
                      <Field label="GA4 Account Email (Internal only)">
                        <Input
                          type="email"
                          value={form.analyticsIntegrations?.googleAnalyticsAccountEmail || ""}
                          onChange={(e) =>
                            updateNested("analyticsIntegrations", "googleAnalyticsAccountEmail", e.target.value)
                          }
                          placeholder="analytics@kraviona.com"
                        />
                      </Field>
                      <Field label="Google Tag Manager Container ID">
                        <Input
                          value={form.analyticsIntegrations?.googleTagManagerId || ""}
                          onChange={(e) =>
                            updateNested("analyticsIntegrations", "googleTagManagerId", e.target.value)
                          }
                          placeholder="GTM-XXXXXXX"
                          className="font-mono text-[13px]"
                        />
                      </Field>
                      <Field label="Google AdSense Publisher ID">
                        <Input
                          value={form.analyticsIntegrations?.googleAdsenseAccount || ""}
                          onChange={(e) =>
                            updateNested("analyticsIntegrations", "googleAdsenseAccount", e.target.value)
                          }
                          placeholder="ca-pub-2639855770462648"
                          className="font-mono text-[13px]"
                        />
                      </Field>
                      <Field label="Google News SwG Product ID">
                        <Input
                          value={form.analyticsIntegrations?.googleNewsSwgProductId || ""}
                          onChange={(e) =>
                            updateNested("analyticsIntegrations", "googleNewsSwgProductId", e.target.value)
                          }
                          placeholder="CAow_su3DA:openaccess"
                          className="font-mono text-[13px]"
                        />
                      </Field>
                      <Field label="Microsoft Clarity Project ID">
                        <Input
                          value={form.analyticsIntegrations?.microsoftClarityId || ""}
                          onChange={(e) =>
                            updateNested("analyticsIntegrations", "microsoftClarityId", e.target.value)
                          }
                          placeholder="Optional Clarity ID"
                          className="font-mono text-[13px]"
                        />
                      </Field>
                      <Field label="Meta Pixel ID">
                        <Input
                          value={form.analyticsIntegrations?.metaPixelId || ""}
                          onChange={(e) =>
                            updateNested("analyticsIntegrations", "metaPixelId", e.target.value)
                          }
                          placeholder="Optional Meta Pixel ID"
                          className="font-mono text-[13px]"
                        />
                      </Field>
                    </div>

                    <div className="space-y-2.5 pt-1">
                      <SwitchRow
                        label="Enable Google Tag Manager (GTM)"
                        description="Loads GTM container immediately for analytics and event tags."
                        checked={form.analyticsIntegrations?.googleTagManagerEnabled !== false}
                        onChange={(val) =>
                          updateNested("analyticsIntegrations", "googleTagManagerEnabled", val)
                        }
                      />
                      <SwitchRow
                        label="Enable Google AdSense"
                        description="Outputs google-adsense-account meta tag and loads AdSense on content pages."
                        checked={form.analyticsIntegrations?.googleAdsenseEnabled !== false}
                        onChange={(val) =>
                          updateNested("analyticsIntegrations", "googleAdsenseEnabled", val)
                        }
                      />
                      <SwitchRow
                        label="Enable Google News Subscribe with Google"
                        description="Initializes SwG basic news reader revenue integration."
                        checked={form.analyticsIntegrations?.googleNewsSwgEnabled !== false}
                        onChange={(val) =>
                          updateNested("analyticsIntegrations", "googleNewsSwgEnabled", val)
                        }
                      />
                    </div>
                  </Panel>
                </div>

                <div className="space-y-5 xl:col-span-5">
                  <Panel
                    title="Connected Site Accounts Summary"
                    description="Live values currently pushed to kraviona.com."
                    bodyClassName="p-4 sm:p-5 space-y-3"
                  >
                    <div className="space-y-2 text-[13px]">
                      {[
                        ["Google Search Console", form.analyticsIntegrations?.googleSearchConsoleVerification || "Not set"],
                        ["GA4 Measurement ID", form.analyticsIntegrations?.googleAnalyticsId || "Not set"],
                        ["Google Tag Manager", form.analyticsIntegrations?.googleTagManagerId || "Disabled"],
                        ["AdSense Publisher", form.analyticsIntegrations?.googleAdsenseAccount || "Not set"],
                        ["Google News SwG", form.analyticsIntegrations?.googleNewsSwgProductId || "Not set"],
                      ].map(([name, val]) => (
                        <div
                          key={name}
                          className="flex items-center justify-between gap-3 rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] px-3 py-2"
                        >
                          <span className="flex items-center gap-2 text-[#5C6865]">
                            <CheckCircle2 size={14} className="text-[#156E3F]" />
                            <span>{name}</span>
                          </span>
                          <span className="max-w-[190px] truncate font-mono text-[12px] font-medium text-[#17211F]">
                            {val}
                          </span>
                        </div>
                      ))}
                    </div>
                  </Panel>

                  <Panel
                    title="Private Account Reference Notes"
                    description="Internal notes for your team (never sent to public frontend endpoints)."
                    bodyClassName="p-4 sm:p-5"
                  >
                    <Field label="Webmaster, DNS & Analytics Account Notes">
                      <Textarea
                        rows={7}
                        value={form.analyticsIntegrations?.accountNotes || ""}
                        onChange={(e) =>
                          updateNested("analyticsIntegrations", "accountNotes", e.target.value)
                        }
                        placeholder="Record which Google Workspace account owns GSC, GA4, AdSense, Cloudflare, etc."
                      />
                    </Field>
                  </Panel>
                </div>
              </div>
            )}

            {activeTab === "robots" && (
              <Panel
                title="robots.txt Control"
                description="Directly powers https://www.kraviona.com/robots.txt with instant Next.js cache revalidation."
                bodyClassName="p-4 sm:p-5 space-y-4"
                action={
                  <div className="flex items-center gap-2">
                    <LiveEndpointLink path="/robots.txt" />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => resetKeyToDefault("robotsOverride")}
                    >
                      <RotateCcw size={13} />
                      <span>Load live default</span>
                    </Button>
                  </div>
                }
              >
                <Field
                  label="robots.txt Directives"
                  hint="Include User-agent rules, Disallow paths, and Sitemap index URLs."
                >
                  <Textarea
                    rows={22}
                    value={form.robotsOverride || ""}
                    onChange={(e) => updateRoot("robotsOverride", e.target.value)}
                    className="font-mono text-[13px] leading-relaxed"
                  />
                </Field>
              </Panel>
            )}
            {activeTab === "ai" && (
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                <Panel
                  title="llms.txt Control"
                  description="Served at https://www.kraviona.com/llms.txt for LLM indexing and citation discovery."
                  bodyClassName="p-4 sm:p-5 space-y-4"
                  action={
                    <div className="flex items-center gap-2">
                      <LiveEndpointLink path="/llms.txt" />
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => resetKeyToDefault("llmsOverride")}
                      >
                        <RotateCcw size={13} />
                        <span>Live default</span>
                      </Button>
                    </div>
                  }
                >
                  <Field label="Delivery mode">
                    <Select
                      value={form.seoSettings?.llmsMode || "custom"}
                      onChange={(e) => updateNested("seoSettings", "llmsMode", e.target.value)}
                    >
                      <option value="custom">Custom Markdown text (exact control)</option>
                      <option value="dynamic">Auto-generated dynamically from CMS posts & services</option>
                    </Select>
                  </Field>

                  <Field
                    label="llms.txt Content"
                    hint="Used when delivery mode is set to Custom Markdown text."
                  >
                    <Textarea
                      rows={20}
                      value={form.llmsOverride || ""}
                      onChange={(e) => updateRoot("llmsOverride", e.target.value)}
                      className="font-mono text-[13px] leading-relaxed"
                    />
                  </Field>
                </Panel>

                <Panel
                  title="ai.txt Control"
                  description="Served at https://www.kraviona.com/ai.txt for AI crawler permissions & attribution."
                  bodyClassName="p-4 sm:p-5 space-y-4"
                  action={
                    <div className="flex items-center gap-2">
                      <LiveEndpointLink path="/ai.txt" />
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => resetKeyToDefault("aiTxtOverride")}
                      >
                        <RotateCcw size={13} />
                        <span>Live default</span>
                      </Button>
                    </div>
                  }
                >
                  <Field label="Delivery mode">
                    <Select
                      value={form.seoSettings?.aiTxtMode || "custom"}
                      onChange={(e) => updateNested("seoSettings", "aiTxtMode", e.target.value)}
                    >
                      <option value="custom">Custom policy text (exact control)</option>
                      <option value="dynamic">Auto-generated dynamically from public site URLs</option>
                    </Select>
                  </Field>

                  <Field
                    label="ai.txt Directives"
                    hint="Used when delivery mode is set to Custom policy text."
                  >
                    <Textarea
                      rows={20}
                      value={form.aiTxtOverride || ""}
                      onChange={(e) => updateRoot("aiTxtOverride", e.target.value)}
                      className="font-mono text-[13px] leading-relaxed"
                    />
                  </Field>
                </Panel>
              </div>
            )}

            {activeTab === "sitemaps" && (
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                <div className="space-y-5 xl:col-span-5">
                  <Panel
                    title="XML Sitemap Sections"
                    description="Toggle which sitemaps are exposed in /sitemap.xml."
                    bodyClassName="p-4 sm:p-5 space-y-2.5"
                    action={
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => resetKeyToDefault("sitemapSettings")}
                      >
                        <RotateCcw size={13} />
                        <span>Reset</span>
                      </Button>
                    }
                  >
                    <SwitchRow
                      label="Pages Sitemap (/sitemap/pages.xml)"
                      description="Core marketing pages and CMS dynamic landing pages"
                      checked={form.sitemapSettings?.includePages !== false}
                      onChange={(val) => updateNested("sitemapSettings", "includePages", val)}
                    />
                    <SwitchRow
                      label="Services Sitemap (/sitemap/services.xml)"
                      description="Service hubs and detailed service routes"
                      checked={form.sitemapSettings?.includeServices !== false}
                      onChange={(val) => updateNested("sitemapSettings", "includeServices", val)}
                    />
                    <SwitchRow
                      label="Categories Sitemap (/sitemap/categories.xml)"
                      description="Topic archive index pages"
                      checked={form.sitemapSettings?.includeCategories !== false}
                      onChange={(val) => updateNested("sitemapSettings", "includeCategories", val)}
                    />
                    <SwitchRow
                      label="Careers Sitemap (/sitemap/careers.xml)"
                      description="Active public job openings"
                      checked={form.sitemapSettings?.includeCareers !== false}
                      onChange={(val) => updateNested("sitemapSettings", "includeCareers", val)}
                    />
                    <SwitchRow
                      label="News Sitemap (/sitemap/news.xml)"
                      description="Published news articles"
                      checked={form.sitemapSettings?.includeNews !== false}
                      onChange={(val) => updateNested("sitemapSettings", "includeNews", val)}
                    />
                    <SwitchRow
                      label="Blog Sitemap (/sitemap/blog.xml)"
                      description="Published engineering & SEO blog posts"
                      checked={form.sitemapSettings?.includeBlog !== false}
                      onChange={(val) => updateNested("sitemapSettings", "includeBlog", val)}
                    />
                    <SwitchRow
                      label="Category Sub-Sitemaps (/sitemap/category-*.xml)"
                      description="Individual per-category XML sitemaps"
                      checked={form.sitemapSettings?.includeCategorySubSitemaps !== false}
                      onChange={(val) =>
                        updateNested("sitemapSettings", "includeCategorySubSitemaps", val)
                      }
                    />

                    <div className="flex flex-wrap gap-1.5 pt-2">
                      <LiveEndpointLink path="/sitemap.xml" />
                      <LiveEndpointLink path="/sitemap/pages.xml" />
                      <LiveEndpointLink path="/sitemap/blog.xml" />
                      <LiveEndpointLink path="/sitemap/news.xml" />
                      <LiveEndpointLink path="/sitemap/services.xml" />
                    </div>
                  </Panel>
                </div>

                <div className="space-y-5 xl:col-span-7">
                  <Panel
                    title="Excluded Slugs, Paths & Custom URLs"
                    description="Fine-grained URL filtering synchronized with all XML sitemap generators."
                    bodyClassName="p-4 sm:p-5 space-y-4"
                  >
                    <Field
                      label="Excluded Post Slugs (one slug per line)"
                      hint="Matching posts are filtered out of blog, news, category, and full sitemaps."
                    >
                      <Textarea
                        rows={8}
                        value={excludedSlugsText}
                        onChange={(e) => setExcludedSlugsText(e.target.value)}
                        className="font-mono text-[13px]"
                        placeholder="old-duplicate-slug"
                      />
                    </Field>

                    <Field
                      label="Excluded URL Paths (one path per line, e.g. /test-page)"
                      hint="Exact URL paths to exclude from generated XML sitemaps."
                    >
                      <Textarea
                        rows={4}
                        value={excludedPathsText}
                        onChange={(e) => setExcludedPathsText(e.target.value)}
                        className="font-mono text-[13px]"
                        placeholder="/promo-archive"
                      />
                    </Field>

                    <Field
                      label="Extra Custom URLs to Include (one per line)"
                      hint="Format: /custom-landing  or  /custom-landing | weekly | 0.8"
                    >
                      <Textarea
                        rows={5}
                        value={customUrlsText}
                        onChange={(e) => setCustomUrlsText(e.target.value)}
                        className="font-mono text-[13px]"
                        placeholder="/solutions/enterprise-ai | weekly | 0.85"
                      />
                    </Field>
                  </Panel>
                </div>
              </div>
            )}

            {activeTab === "meta" && (
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                <div className="space-y-5 xl:col-span-7">
                  <Panel
                    title="Global SEO Metadata & Social Defaults"
                    description="Synced directly with Next.js root generateMetadata() across kraviona.com."
                    bodyClassName="p-4 sm:p-5 space-y-4"
                    action={
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => resetKeyToDefault("seoSettings")}
                      >
                        <RotateCcw size={13} />
                        <span>Live default</span>
                      </Button>
                    }
                  >
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field label="Default Site Title">
                        <Input
                          value={form.seoSettings?.siteTitleDefault || ""}
                          onChange={(e) =>
                            updateNested("seoSettings", "siteTitleDefault", e.target.value)
                          }
                        />
                      </Field>
                      <Field label="Title Template">
                        <Input
                          value={form.seoSettings?.titleTemplate || ""}
                          onChange={(e) =>
                            updateNested("seoSettings", "titleTemplate", e.target.value)
                          }
                          placeholder="%s | Kraviona"
                        />
                      </Field>
                    </div>

                    <Field label="Default Meta Description">
                      <Textarea
                        rows={3}
                        value={form.seoSettings?.metaDescription || ""}
                        onChange={(e) =>
                          updateNested("seoSettings", "metaDescription", e.target.value)
                        }
                      />
                    </Field>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field label="OpenGraph Title">
                        <Input
                          value={form.seoSettings?.ogTitle || ""}
                          onChange={(e) =>
                            updateNested("seoSettings", "ogTitle", e.target.value)
                          }
                        />
                      </Field>
                      <Field label="Twitter / X Handle">
                        <Input
                          value={form.seoSettings?.twitterHandle || ""}
                          onChange={(e) =>
                            updateNested("seoSettings", "twitterHandle", e.target.value)
                          }
                        />
                      </Field>
                    </div>

                    <Field label="OpenGraph Description">
                      <Textarea
                        rows={2}
                        value={form.seoSettings?.ogDescription || ""}
                        onChange={(e) =>
                          updateNested("seoSettings", "ogDescription", e.target.value)
                        }
                      />
                    </Field>

                    <Field label="Default OpenGraph Image Path or URL">
                      <Input
                        value={form.seoSettings?.ogImage || ""}
                        onChange={(e) =>
                          updateNested("seoSettings", "ogImage", e.target.value)
                        }
                      />
                    </Field>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <SwitchRow
                        label="Allow search indexing (index)"
                        description="Global robots meta index directive"
                        checked={form.seoSettings?.defaultRobotsIndex !== false}
                        onChange={(val) =>
                          updateNested("seoSettings", "defaultRobotsIndex", val)
                        }
                      />
                      <SwitchRow
                        label="Allow link following (follow)"
                        description="Global robots meta follow directive"
                        checked={form.seoSettings?.defaultRobotsFollow !== false}
                        onChange={(val) =>
                          updateNested("seoSettings", "defaultRobotsFollow", val)
                        }
                      />
                    </div>
                  </Panel>
                </div>

                <div className="space-y-5 xl:col-span-5">
                  <Panel
                    title="ads.txt Verification"
                    description="Served at https://www.kraviona.com/ads.txt for authorized sellers."
                    bodyClassName="p-4 sm:p-5 space-y-3"
                    action={
                      <div className="flex items-center gap-2">
                        <LiveEndpointLink path="/ads.txt" />
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => resetKeyToDefault("adsTxtContent")}
                        >
                          <RotateCcw size={13} />
                          <span>Default</span>
                        </Button>
                      </div>
                    }
                  >
                    <Field label="Authorized Digital Sellers (ads.txt)">
                      <Textarea
                        rows={4}
                        value={form.adsTxtContent || ""}
                        onChange={(e) => updateRoot("adsTxtContent", e.target.value)}
                        className="font-mono text-[13px]"
                      />
                    </Field>
                  </Panel>

                  <Panel
                    title="Custom Code Injection"
                    description="Optional HTML/script snippets for <head>, <body> open, and before </body>."
                    bodyClassName="p-4 sm:p-5 space-y-4"
                  >
                    <Field label="Head Injection (<head>)">
                      <Textarea
                        rows={4}
                        value={form.headerCode || ""}
                        onChange={(e) => updateRoot("headerCode", e.target.value)}
                        className="font-mono text-[12px]"
                        placeholder="<!-- Optional meta or verification scripts -->"
                      />
                    </Field>
                    <Field label="Body Start Injection (<body>)">
                      <Textarea
                        rows={3}
                        value={form.bodyCode || ""}
                        onChange={(e) => updateRoot("bodyCode", e.target.value)}
                        className="font-mono text-[12px]"
                        placeholder="<!-- Optional body snippets -->"
                      />
                    </Field>
                    <Field label="Footer Injection (before </body>)">
                      <Textarea
                        rows={3}
                        value={form.footerCode || ""}
                        onChange={(e) => updateRoot("footerCode", e.target.value)}
                        className="font-mono text-[12px]"
                        placeholder="<!-- Optional footer scripts -->"
                      />
                    </Field>
                  </Panel>
                </div>
              </div>
            )}

            <StickySaveBar
              dirty={dirty}
              saving={saving}
              onSave={handleSave}
              onCancel={handleDiscard}
              saveLabel="Save & sync to website"
              cancelLabel="Discard changes"
            />
          </>
        ) : null}
      </div>
    </Frame>
  );
}