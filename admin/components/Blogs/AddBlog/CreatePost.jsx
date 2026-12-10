"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  Edit3,
  FileText,
  HelpCircle,
  Lightbulb,
  Loader2,
  Newspaper,
  Plus,
  RotateCcw,
  Save,
  Search,
  Send,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import TiptapEditor from "./TiptapEditor";
import ImageUploader from "./ImageUploader";
import {
  autoFillSeoAeoFields,
  computeSeoGeoAeoScore,
  extractTableOfContents,
  generateSlug,
  parseSmartPaste,
  stripHtml,
} from "./blogHelpers";

const cx = (...classes) => classes.filter(Boolean).join(" ");

const toDateTimeLocalValue = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
};

// ─── Shared UI Primitives (Kraviona Palette) ─────────────────────────────────
const Input = React.forwardRef(({ className, error, ...props }, ref) => (
  <input
    ref={ref}
    {...props}
    className={cx(
      "h-10 w-full rounded-xl border bg-white px-3.5 text-sm text-[#123f46] outline-none transition placeholder:text-[#8aa2a6]",
      error
        ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100"
        : "border-[#0f5960]/20 focus:border-[#0f5960] focus:ring-2 focus:ring-[#0f5960]/12",
      className,
    )}
  />
));
Input.displayName = "Input";

const Textarea = ({ className, error, rows = 3, ...props }) => (
  <textarea
    rows={rows}
    {...props}
    className={cx(
      "w-full resize-y rounded-xl border bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#123f46] outline-none transition placeholder:text-[#8aa2a6]",
      error
        ? "border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100"
        : "border-[#0f5960]/20 focus:border-[#0f5960] focus:ring-2 focus:ring-[#0f5960]/12",
      className,
    )}
  />
);

const Field = ({ label, required, hint, error, rightSlot, children, className }) => (
  <div className={cx("flex flex-col gap-1.5", className)}>
    {(label || rightSlot) && (
      <div className="flex items-center justify-between gap-2">
        {label && (
          <label className="text-xs font-bold uppercase tracking-wider text-[#4f6b6f]">
            {label}
            {required && <span className="ml-0.5 text-[#d85e3d]">*</span>}
          </label>
        )}
        {rightSlot}
      </div>
    )}
    {children}
    {error ? (
      <p className="flex items-center gap-1 text-xs font-medium text-red-600">
        <AlertCircle size={12} /> {error}
      </p>
    ) : hint ? (
      <p className="text-xs text-[#5d7679]">{hint}</p>
    ) : null}
  </div>
);

const Toggle = ({ checked, onChange, label, description }) => (
  <label className="flex cursor-pointer items-start gap-3">
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cx(
        "relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#0f5960]/30",
        checked ? "bg-[#0f5960]" : "bg-[#dce6e5]",
      )}
    >
      <span
        className={cx(
          "absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-200",
          checked ? "translate-x-4" : "translate-x-0",
        )}
      />
    </button>
    {(label || description) && (
      <div>
        {label && <p className="text-sm font-semibold text-[#123f46]">{label}</p>}
        {description && <p className="text-xs text-[#5d7679]">{description}</p>}
      </div>
    )}
  </label>
);

const TagInput = ({ tags, setTags, placeholder = "Type or paste comma-separated keywords" }) => {
  const [input, setInput] = useState("");

  const addMany = (raw) => {
    const incoming = String(raw || "")
      .split(/[,\n]+/)
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);
    if (!incoming.length) {
      setInput("");
      return;
    }
    const merged = [...tags];
    for (const item of incoming) {
      if (!merged.includes(item)) merged.push(item);
    }
    setTags(merged);
    setInput("");
  };

  return (
    <div
      className="flex min-h-[42px] cursor-text flex-wrap items-center gap-1.5 rounded-xl border border-[#0f5960]/20 bg-white p-2 transition focus-within:border-[#0f5960] focus-within:ring-2 focus-within:ring-[#0f5960]/12"
      onClick={(e) => e.currentTarget.querySelector("input")?.focus()}
    >
      {tags.map((tag, i) => (
        <span
          key={`${tag}-${i}`}
          className="inline-flex items-center gap-1 rounded-full border border-[#0f5960]/20 bg-[#edf5f4] px-2.5 py-0.5 text-xs font-semibold text-[#0f5960]"
        >
          {tag}
          <button
            type="button"
            onClick={() => setTags(tags.filter((_, idx) => idx !== i))}
            className="text-[#5d7679] hover:text-[#b94b31]"
            aria-label={`Remove ${tag}`}
          >
            <X size={11} />
          </button>
        </span>
      ))}
      <input
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onPaste={(e) => {
          const text = e.clipboardData?.getData("text/plain") || "";
          if (text.includes(",") || text.includes("\n")) {
            e.preventDefault();
            addMany(text);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            addMany(input);
          }
          if (e.key === "Backspace" && !input && tags.length) {
            setTags(tags.slice(0, -1));
          }
        }}
        onBlur={() => input.trim() && addMany(input)}
        placeholder={tags.length === 0 ? placeholder : ""}
        className="min-w-[120px] flex-1 bg-transparent py-0.5 text-sm text-[#123f46] outline-none placeholder:text-[#8aa2a6]"
      />
    </div>
  );
};

const CharBar = ({ value, min, ideal, max }) => {
  const len = value?.length ?? 0;
  const pct = Math.min((len / max) * 100, 100);
  const color =
    len === 0 ? "#8aa2a6" : len < min ? "#d97706" : len <= ideal ? "#0f5960" : len <= max ? "#d97706" : "#dc2626";
  const label =
    len === 0 ? "Auto-filled on save" : len < min ? "Short" : len <= ideal ? "Ideal" : len <= max ? "Long" : "Too long";

  return (
    <div className="space-y-1">
      <div className="h-1 overflow-hidden rounded-full bg-[#edf5f4]">
        <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, background: color }} />
      </div>
      <div className="flex justify-between text-[11px]">
        <span className="font-medium" style={{ color }}>{label}</span>
        <span className="tabular-nums text-[#5d7679]">{len}/{max}</span>
      </div>
    </div>
  );
};

// ─── Initial State & Normalizer (Full Backend Compatibility) ──────────────────
const INITIAL = {
  title: "",
  slug: "",
  content: "",
  excerpt: "",
  quickAnswer: "",
  keyTakeaways: [],
  tableOfContents: [],
  primaryTopicCluster: "",
  supportingTopicClusters: [],
  category: "",
  featuredImage: { url: "", altText: "", width: undefined, height: undefined, sizeInBytes: undefined },
  bannerImage: { url: "", altText: "" },
  videoEmbedded: { hasVideo: false, videoUrl: "", thumbnailUrl: "", name: "", duration: "" },
  isCommentEnabled: true,
  isAccessibleForFree: true,
  contentSourceType: "Human",
  contentType: "blog",
  status: "draft",
  scheduledAt: "",
  schemaType: "BlogPosting",
  language: "en",
  alternateLanguageVersions: [],
  metaTitle: "",
  metaDescription: "",
  canonicalUrl: "",
  isNoIndex: false,
  isNoFollow: false,
  keywords: [],
  focusKeywords: [],
  semanticKeywords: [],
  ogTitle: "",
  ogDescription: "",
  ogImage: "",
  twitterTitle: "",
  twitterDescription: "",
  twitterCard: "summary_large_image",
  faqSchema: [],
  structuredDataOverride: null,
  sources: [],
  statistics: [],
  relatedPosts: [],
  tags: [],
};

const getInitialData = () => ({
  ...INITIAL,
  keyTakeaways: [],
  tableOfContents: [],
  supportingTopicClusters: [],
  alternateLanguageVersions: [],
  keywords: [],
  focusKeywords: [],
  semanticKeywords: [],
  faqSchema: [],
  sources: [],
  statistics: [],
  relatedPosts: [],
  tags: [],
  featuredImage: { ...INITIAL.featuredImage },
  bannerImage: { ...INITIAL.bannerImage },
  videoEmbedded: { ...INITIAL.videoEmbedded },
});

const normalizePostForForm = (post) => ({
  ...getInitialData(),
  title: post.title || "",
  slug: post.slug || "",
  content: post.content || "",
  excerpt: post.excerpt || "",
  quickAnswer: post.quickAnswer || "",
  keyTakeaways: Array.isArray(post.keyTakeaways) ? post.keyTakeaways : [],
  tableOfContents: Array.isArray(post.tableOfContents) ? post.tableOfContents : [],
  primaryTopicCluster: post.primaryTopicCluster || "",
  supportingTopicClusters: Array.isArray(post.supportingTopicClusters) ? post.supportingTopicClusters : [],
  category: typeof post.category === "string" ? post.category : post.category?.name || "",
  featuredImage: { ...INITIAL.featuredImage, ...(post.featuredImage || {}) },
  bannerImage: { ...INITIAL.bannerImage, ...(post.bannerImage || {}) },
  videoEmbedded: { ...INITIAL.videoEmbedded, ...(post.videoEmbedded || {}) },
  isCommentEnabled: post.isCommentEnabled ?? true,
  isAccessibleForFree: post.isAccessibleForFree ?? true,
  contentSourceType: post.contentSourceType || "Human",
  contentType: post.contentType || "blog",
  status: post.status || "draft",
  scheduledAt: toDateTimeLocalValue(post.scheduledAt),
  schemaType: post.schemaType || "BlogPosting",
  language: post.language || "en",
  alternateLanguageVersions: Array.isArray(post.alternateLanguageVersions) ? post.alternateLanguageVersions : [],
  metaTitle: post.metaTitle || "",
  metaDescription: post.metaDescription || "",
  canonicalUrl: post.canonicalUrl || "",
  isNoIndex: Boolean(post.isNoIndex),
  isNoFollow: Boolean(post.isNoFollow),
  keywords: Array.isArray(post.keywords) ? post.keywords : [],
  focusKeywords: Array.isArray(post.focusKeywords) ? post.focusKeywords : [],
  semanticKeywords: Array.isArray(post.semanticKeywords) ? post.semanticKeywords : [],
  ogTitle: post.ogTitle || "",
  ogDescription: post.ogDescription || "",
  ogImage: post.ogImage || "",
  twitterTitle: post.twitterTitle || "",
  twitterDescription: post.twitterDescription || "",
  twitterCard: post.twitterCard || "summary_large_image",
  faqSchema: Array.isArray(post.faqSchema) ? post.faqSchema : [],
  structuredDataOverride: post.structuredDataOverride ?? null,
  sources: Array.isArray(post.sources) ? post.sources : [],
  statistics: Array.isArray(post.statistics) ? post.statistics : [],
  relatedPosts: Array.isArray(post.relatedPosts) ? post.relatedPosts : [],
  tags: Array.isArray(post.tags) ? post.tags : [],
});

const validate = (data, submitStatus) => {
  const e = {};
  if (!data.title.trim()) e.title = "Title is required";
  else if (data.title.trim().length < 10) e.title = "Minimum 10 characters";

  if (!data.slug.trim()) e.slug = "Slug is required";
  else if (!/^[a-z0-9-]+$/.test(data.slug)) e.slug = "Lowercase letters, numbers, and hyphens only";

  if (!data.category) e.category = "Please select a category";

  const contentText = stripHtml(data.content);
  const minContent = submitStatus === "published" ? 50 : 10;
  if (!contentText) e.content = "Post content is required";
  else if (contentText.length < minContent) e.content = `Write at least ${minContent} characters`;

  if (!data.excerpt.trim()) e.excerpt = "Summary / Excerpt is required (or click Auto-Fill)";
  else if (data.excerpt.trim().length < 10) e.excerpt = "Minimum 10 characters";

  if (!data.featuredImage.url.trim()) e.featuredImageUrl = "Featured image is required";

  if (submitStatus === "scheduled") {
    const scheduleDate = new Date(data.scheduledAt);
    if (!data.scheduledAt) e.scheduledAt = "Choose a future date & time";
    else if (Number.isNaN(scheduleDate.getTime())) e.scheduledAt = "Invalid schedule date";
    else if (scheduleDate <= new Date()) e.scheduledAt = "Schedule time must be in the future";
  }

  return e;
};

const buildPayload = (data, status, categoryPrefix) => {
  const finalSlug = data.slug.trim() || generateSlug(data.title);
  const finalMetaTitle = (data.metaTitle || data.title).trim().slice(0, 120);
  const finalMetaDescription = (data.metaDescription || data.excerpt).trim().slice(0, 300);
  const finalKeywords = data.keywords.length ? data.keywords : data.focusKeywords;
  const finalCanonical =
    data.canonicalUrl.trim() || `https://www.kraviona.com/${categoryPrefix || "blog"}/${finalSlug}`;
  const toc = extractTableOfContents(data.content);

  return {
    title: data.title.trim(),
    slug: finalSlug,
    content: data.content,
    excerpt: data.excerpt.trim(),
    quickAnswer: data.quickAnswer?.trim() || undefined,
    keyTakeaways: data.keyTakeaways.map((t) => String(t).trim()).filter(Boolean),
    tableOfContents: toc.length ? toc : data.tableOfContents,
    primaryTopicCluster: data.primaryTopicCluster.trim() || generateSlug(data.category) || "technology",
    supportingTopicClusters: data.supportingTopicClusters,
    tags: data.tags,
    featuredImage: {
      url: data.featuredImage.url.trim(),
      altText: (data.featuredImage.altText || data.focusKeywords[0] || data.title).trim(),
      ...(data.featuredImage.width && { width: data.featuredImage.width }),
      ...(data.featuredImage.height && { height: data.featuredImage.height }),
      ...(data.featuredImage.sizeInBytes && { sizeInBytes: data.featuredImage.sizeInBytes }),
    },
    bannerImage: data.bannerImage.url.trim()
      ? { url: data.bannerImage.url.trim(), altText: data.bannerImage.altText.trim() }
      : null,
    videoEmbedded: data.videoEmbedded,
    metaTitle: finalMetaTitle,
    metaDescription: finalMetaDescription,
    keywords: finalKeywords,
    focusKeywords: data.focusKeywords,
    semanticKeywords: data.semanticKeywords,
    canonicalUrl: finalCanonical,
    isNoIndex: data.isNoIndex,
    isNoFollow: data.isNoFollow,
    schemaType: data.schemaType,
    structuredDataOverride: data.structuredDataOverride,
    language: data.language,
    alternateLanguageVersions: data.alternateLanguageVersions,
    ogTitle: (data.ogTitle || finalMetaTitle).trim(),
    ogDescription: (data.ogDescription || finalMetaDescription).trim(),
    ogImage: data.ogImage?.trim() || data.featuredImage?.url,
    twitterTitle: (data.twitterTitle || finalMetaTitle).trim(),
    twitterDescription: (data.twitterDescription || finalMetaDescription).trim(),
    twitterCard: data.twitterCard,
    faqSchema: data.faqSchema.filter((f) => f.question?.trim() && f.answer?.trim()),
    sources: data.sources.filter((s) => s.name?.trim()),
    statistics: data.statistics.filter((s) => s.stat?.trim()),
    relatedPosts: data.relatedPosts,
    isAccessibleForFree: data.isAccessibleForFree,
    status,
    ...(status === "scheduled" && { scheduledAt: new Date(data.scheduledAt).toISOString() }),
    contentSourceType: data.contentSourceType,
    contentType: data.contentType || "blog",
    isCommentEnabled: data.isCommentEnabled,
    category: data.category,
  };
};

// ─── Main Component ───────────────────────────────────────────────────────────
export default function CreatePost({ mode = "create", postId }) {
  const router = useRouter();
  const isEdit = mode === "edit";
  const [data, setData] = useState(() => getInitialData());
  const [categories, setCategories] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(isEdit);
  const [loadError, setLoadError] = useState("");
  const [toast, setToast] = useState(null);
  const [editingSlug, setEditingSlug] = useState(false);
  const [seoOpen, setSeoOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [smartPasteOpen, setSmartPasteOpen] = useState(false);
  const [smartPasteText, setSmartPasteText] = useState("");
  const isSlugManuallyEdited = useRef(false);

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/categories`)
      .then((r) => r.json())
      .then((j) => setCategories(j.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!isEdit || !postId) return;
    let ignore = false;

    const fetchPost = async () => {
      setInitializing(true);
      setLoadError("");
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/private/post/${postId}`, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
        });
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.message || "Failed to load post");
        if (ignore) return;
        isSlugManuallyEdited.current = true;
        setData(normalizePostForForm(json.data || {}));
      } catch (err) {
        if (!ignore) setLoadError(err.message || "Failed to load post");
      } finally {
        if (!ignore) setInitializing(false);
      }
    };

    fetchPost();
    return () => {
      ignore = true;
    };
  }, [isEdit, postId]);

  const selectedCat = categories.find((c) => c.name === data.category || c.slug === data.category);
  const categoryPrefix = selectedCat?.slug || (data.contentType === "news" ? "news" : "blog");
  const set = (key) => (val) => setData((p) => ({ ...p, [key]: val }));
  const setNested = (parent, key) => (val) =>
    setData((p) => ({ ...p, [parent]: { ...p[parent], [key]: val } }));

  const seoReport = useMemo(() => computeSeoGeoAeoScore(data), [data]);
  const readingTime = Math.max(1, Math.round(seoReport.wordCount / 200));

  const handleTitleChange = (val) => {
    setData((p) => ({
      ...p,
      title: val,
      slug: isSlugManuallyEdited.current ? p.slug : generateSlug(val),
    }));
  };

  const handleAutoFillSeoAeo = () => {
    setData((prev) => autoFillSeoAeoFields(prev, categoryPrefix));
    setToast({ tone: "success", message: "SEO, GEO & AEO fields auto-filled from your post!" });
  };

  const handleApplySmartPaste = () => {
    const parsed = parseSmartPaste(smartPasteText);
    if (!parsed) return;
    setData((prev) => {
      const nextTitle = prev.title.trim() || parsed.title;
      const nextSlug =
        prev.slug.trim() || parsed.slug || (nextTitle ? generateSlug(nextTitle) : "");
      return {
        ...prev,
        title: nextTitle,
        slug: nextSlug,
        excerpt: prev.excerpt.trim() || parsed.excerpt,
        quickAnswer: prev.quickAnswer.trim() || parsed.quickAnswer,
        metaTitle: prev.metaTitle.trim() || parsed.metaTitle,
        metaDescription: prev.metaDescription.trim() || parsed.metaDescription,
        keyTakeaways:
          prev.keyTakeaways.length > 0 ? prev.keyTakeaways : parsed.keyTakeaways,
        faqSchema: prev.faqSchema.length > 0 ? prev.faqSchema : parsed.faqSchema,
        focusKeywords:
          prev.focusKeywords.length > 0 ? prev.focusKeywords : parsed.focusKeywords,
        tags: prev.tags.length > 0 ? prev.tags : parsed.tags,
        content: parsed.contentHtml || prev.content,
      };
    });
    setSmartPasteText("");
    setSmartPasteOpen(false);
    setToast({ tone: "success", message: "Pasted draft applied! Review & publish when ready." });
  };

  const handleSubmit = useCallback(
    async (submitStatus) => {
      // Auto-fill excerpt from body if empty and body has content so quick copy-paste saves smoothly
      let workingData = data;
      const plainBody = stripHtml(data.content);
      if (!data.excerpt.trim() && plainBody.length >= 10) {
        workingData = { ...data, excerpt: plainBody.slice(0, 195).trim() };
        setData(workingData);
      }

      const errs = validate(workingData, submitStatus);
      setErrors(errs);
      if (Object.keys(errs).length > 0) {
        setToast({ tone: "error", message: "Please fill the highlighted required fields." });
        return;
      }

      const payload = buildPayload(workingData, submitStatus, categoryPrefix);
      const endpoint = isEdit
        ? `${process.env.NEXT_PUBLIC_API_URL}/post/${postId}`
        : `${process.env.NEXT_PUBLIC_API_URL}/create-post`;
      const method = isEdit ? "PATCH" : "POST";

      setLoading(true);
      try {
        const res = await fetch(endpoint, {
          method,
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.message || `Failed to ${isEdit ? "update" : "create"} post`);
        }

        setErrors({});
        setToast({
          tone: "success",
          message:
            submitStatus === "published"
              ? "Post published!"
              : submitStatus === "scheduled"
                ? "Post scheduled!"
                : "Draft saved!",
        });

        if (isEdit && json.data) {
          setData(normalizePostForForm(json.data));
        } else if (!isEdit) {
          setData(getInitialData());
          isSlugManuallyEdited.current = false;
          window.setTimeout(() => router.push("/blog"), 650);
        }
      } catch (err) {
        setToast({ tone: "error", message: err.message || "Something went wrong." });
      } finally {
        setLoading(false);
      }
    },
    [categoryPrefix, data, isEdit, postId, router],
  );

  if (initializing) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm font-semibold text-[#5d7679]">
          <Loader2 size={18} className="animate-spin text-[#0f5960]" />
          Loading post...
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center p-6">
        <div className="max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm">
          <AlertCircle size={24} className="mx-auto text-red-500" />
          <h1 className="mt-3 text-lg font-bold text-[#123f46]">Could not load post</h1>
          <p className="mt-2 text-sm text-[#5d7679]">{loadError}</p>
          <button
            type="button"
            onClick={() => router.push("/blog")}
            className="mt-5 rounded-xl bg-[#0f5960] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0a454b]"
          >
            Back to posts
          </button>
        </div>
      </div>
    );
  }

  const scoreTone =
    seoReport.score >= 80
      ? "text-[#0f5960] bg-[#dcebea]"
      : seoReport.score >= 55
        ? "text-[#8a5b09] bg-[#fff3d7]"
        : "text-[#b94b31] bg-[#fff1ec]";

  return (
    <div className="post-editor-page mx-auto max-w-[1400px] px-4 py-5 sm:px-6 lg:px-8">
      {toast && (
        <div
          role="status"
          className={cx(
            "fixed bottom-5 right-5 z-[70] flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-xl",
            toast.tone === "success" ? "bg-[#0f5960]" : "bg-[#b94b31]",
          )}
        >
          {toast.tone === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          {toast.message}
        </div>
      )}

      {/* ── Single Clean Action Bar ── */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#0f5960]/15 bg-white px-4 py-3 shadow-xs sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/blog"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#0f5960]/15 bg-[#f8fbfa] text-[#0f5960] transition hover:bg-[#dcebea]"
            title="Back to all posts"
          >
            <ArrowLeft size={16} />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-base font-bold text-[#123f46]">
                {data.title.trim() || (isEdit ? "Edit Post" : "Create New Post")}
              </h1>
              <span className="rounded-full bg-[#edf5f4] px-2.5 py-0.5 text-[11px] font-bold capitalize text-[#0f5960]">
                {data.status}
              </span>
            </div>
            <p className="text-xs text-[#5d7679]">
              {seoReport.wordCount} words · {readingTime} min read · SEO/GEO/AEO{" "}
              <span className="font-bold text-[#123f46]">{seoReport.score}/100</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSmartPasteOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#0f5960]/25 bg-[#edf5f4] px-3.5 text-xs font-bold text-[#0f5960] transition hover:bg-[#dcebea]"
          >
            <ClipboardPaste size={14} /> Quick Paste Draft
          </button>
          <button
            type="button"
            onClick={() => handleSubmit("draft")}
            disabled={loading}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#0f5960]/20 bg-white px-3.5 text-xs font-semibold text-[#123f46] transition hover:bg-[#f8fbfa] disabled:opacity-50"
          >
            <Save size={14} /> {isEdit ? "Save Draft" : "Save Draft"}
          </button>
          <button
            type="button"
            onClick={() => handleSubmit(data.status === "scheduled" ? "scheduled" : "published")}
            disabled={loading}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#d85e3d] px-4 text-xs font-bold text-white shadow-xs transition hover:bg-[#b94b31] disabled:opacity-50"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            {loading ? "Saving..." : isEdit ? "Update & Publish" : "Publish Post"}
          </button>
        </div>
      </div>

      {/* ── Main 2-Column Studio ── */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
        {/* LEFT COLUMN */}
        <div className="min-w-0 space-y-6">
          {/* 1. Core Post Card */}
          <section className="rounded-2xl border border-[#0f5960]/15 bg-white p-5 shadow-xs sm:p-6">
            {/* Compact Content Type Toggle */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-xl border border-[#0f5960]/15 bg-[#f8fbfa] p-1">
                <button
                  type="button"
                  onClick={() =>
                    setData((p) => ({
                      ...p,
                      contentType: "blog",
                      schemaType: p.schemaType === "NewsArticle" ? "BlogPosting" : p.schemaType,
                    }))
                  }
                  className={cx(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition",
                    (data.contentType || "blog") === "blog"
                      ? "bg-[#0f5960] text-white shadow-xs"
                      : "text-[#5d7679] hover:text-[#123f46]",
                  )}
                >
                  <FileText size={13} /> Blog Post
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setData((p) => ({
                      ...p,
                      contentType: "news",
                      schemaType: "NewsArticle",
                    }))
                  }
                  className={cx(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition",
                    data.contentType === "news"
                      ? "bg-[#d85e3d] text-white shadow-xs"
                      : "text-[#5d7679] hover:text-[#123f46]",
                  )}
                >
                  <Newspaper size={13} /> Tech News
                </button>
              </div>
              <span className="text-xs text-[#5d7679]">
                URL: <span className="font-medium text-[#123f46]">kraviona.com/{categoryPrefix}/{data.slug || "your-slug"}</span>
              </span>
            </div>

            <div className="space-y-4">
              {/* Title */}
              <Field
                label="Post Title"
                required
                error={errors.title}
                rightSlot={
                  <span className="text-[11px] tabular-nums text-[#5d7679]">
                    {data.title.length}/200
                  </span>
                }
              >
                <Input
                  value={data.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="Write a clear, keyword-rich headline..."
                  maxLength={200}
                  error={errors.title}
                  className="h-12 text-base font-bold sm:text-lg"
                />
              </Field>

              {/* Inline Slug Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0f5960]/12 bg-[#f8fbfa] px-3 py-2 text-xs">
                <div className="flex min-w-0 flex-1 items-center gap-1.5">
                  <span className="font-semibold text-[#5d7679]">Slug:</span>
                  {editingSlug ? (
                    <input
                      type="text"
                      value={data.slug}
                      onChange={(e) => {
                        isSlugManuallyEdited.current = true;
                        set("slug")(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                      }}
                      className="h-7 flex-1 rounded-lg border border-[#0f5960]/25 bg-white px-2 text-xs font-medium text-[#123f46] outline-none focus:border-[#0f5960]"
                      placeholder="your-post-slug"
                    />
                  ) : (
                    <span className="truncate font-medium text-[#0f5960]">
                      /{categoryPrefix}/{data.slug || "auto-generated-from-title"}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingSlug((v) => !v)}
                    className="inline-flex items-center gap-1 font-semibold text-[#0f5960] hover:underline"
                  >
                    <Edit3 size={12} /> {editingSlug ? "Done" : "Edit"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      isSlugManuallyEdited.current = false;
                      set("slug")(generateSlug(data.title));
                    }}
                    className="inline-flex items-center gap-1 font-semibold text-[#5d7679] hover:text-[#123f46]"
                    title="Regenerate from title"
                  >
                    <RotateCcw size={12} /> Reset
                  </button>
                </div>
              </div>
              {errors.slug && (
                <p className="flex items-center gap-1 text-xs font-medium text-red-600">
                  <AlertCircle size={12} /> {errors.slug}
                </p>
              )}

              {/* Category + Summary */}
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Category" required error={errors.category}>
                  <select
                    value={data.category}
                    onChange={(e) => set("category")(e.target.value)}
                    className={cx(
                      "h-10 w-full rounded-xl border bg-white px-3 text-sm font-medium text-[#123f46] outline-none transition",
                      errors.category
                        ? "border-red-400"
                        : "border-[#0f5960]/20 focus:border-[#0f5960]",
                    )}
                  >
                    <option value="">Select category…</option>
                    {categories.map((c) => (
                      <option key={c._id || c.slug || c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field
                  label="Summary / Excerpt"
                  required
                  error={errors.excerpt}
                  className="sm:col-span-2"
                  rightSlot={
                    <span className="text-[11px] tabular-nums text-[#5d7679]">
                      {data.excerpt.length}/300
                    </span>
                  }
                >
                  <Textarea
                    rows={2}
                    maxLength={300}
                    value={data.excerpt}
                    onChange={(e) => set("excerpt")(e.target.value)}
                    placeholder="2-sentence summary shown on blog cards & used as default Meta Description."
                    error={errors.excerpt}
                  />
                </Field>
              </div>
            </div>
          </section>

          {/* 2. Rich Text Editor (Always Preserved!) */}
          <section className="rounded-2xl border border-[#0f5960]/15 bg-white p-4 shadow-xs sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#123f46]">Article Content *</h2>
                <p className="text-xs text-[#5d7679]">
                  Paste directly from ChatGPT, Claude, Google Docs, Word, or Markdown — formatting stays clean.
                </p>
              </div>
              <span className="rounded-full bg-[#edf5f4] px-2.5 py-1 text-[11px] font-semibold text-[#0f5960]">
                Use H2 headings for AEO Table of Contents
              </span>
            </div>

            <div className={errors.content ? "rounded-xl ring-2 ring-red-400" : ""}>
              <TiptapEditor value={data.content} onChange={set("content")} />
            </div>
            {errors.content && (
              <p className="mt-2 flex items-center gap-1 text-xs font-medium text-red-600">
                <AlertCircle size={12} /> {errors.content}
              </p>
            )}
          </section>

          {/* 3. AEO & GEO Boosters (Simple & High Impact) */}
          <section className="rounded-2xl border border-[#0f5960]/15 bg-white p-5 shadow-xs sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#0f5960]/10 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#fff1ec] text-[#d85e3d]">
                  <Sparkles size={16} />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[#123f46]">AEO & GEO Optimization</h2>
                  <p className="text-xs text-[#5d7679]">
                    Helps Google Featured Snippets, ChatGPT, Perplexity & Gemini cite your post directly.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleAutoFillSeoAeo}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#0f5960]/20 bg-[#f8fbfa] px-3 py-1.5 text-xs font-bold text-[#0f5960] transition hover:bg-[#dcebea]"
              >
                <Wand2 size={13} /> Auto-Fill from Content
              </button>
            </div>

            <div className="space-y-6">
              {/* Quick Answer (AEO) */}
              <Field
                label="Quick Answer (AEO — Direct Snippet)"
                hint="Shown in the Direct Answer highlight box at the top of your post (40–60 words ideal)."
                rightSlot={
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#fff1ec] px-2 py-0.5 text-[10px] font-bold text-[#d85e3d]">
                    <Lightbulb size={10} /> Featured Snippet
                  </span>
                }
              >
                <Textarea
                  rows={2}
                  maxLength={600}
                  value={data.quickAnswer}
                  onChange={(e) => set("quickAnswer")(e.target.value)}
                  placeholder="Directly answer the main question in 1–2 crisp sentences..."
                />
              </Field>

              {/* Key Takeaways (GEO) */}
              <Field
                label="Key Takeaways (GEO — Citable Bullets)"
                hint="Paste multiple lines at once into any box — they auto-split into separate bullets."
              >
                <div className="space-y-2">
                  {data.keyTakeaways.map((item, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#edf5f4] text-xs font-bold text-[#0f5960]">
                        {i + 1}
                      </span>
                      <Input
                        value={item}
                        onPaste={(e) => {
                          const pasted = e.clipboardData?.getData("text/plain") || "";
                          if (pasted.includes("\n")) {
                            e.preventDefault();
                            const lines = pasted
                              .split(/\r?\n/)
                              .map((l) => l.replace(/^[-*+•\d.)]+\s*/, "").trim())
                              .filter(Boolean);
                            if (lines.length) {
                              const next = [...data.keyTakeaways];
                              next.splice(i, 1, ...lines);
                              set("keyTakeaways")(next);
                            }
                          }
                        }}
                        onChange={(e) =>
                          set("keyTakeaways")(
                            data.keyTakeaways.map((t, idx) => (idx === i ? e.target.value : t)),
                          )
                        }
                        placeholder={`Takeaway ${i + 1}`}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          set("keyTakeaways")(data.keyTakeaways.filter((_, idx) => idx !== i))
                        }
                        className="rounded-lg p-1.5 text-[#8aa2a6] hover:bg-red-50 hover:text-red-600"
                        aria-label="Remove takeaway"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => set("keyTakeaways")([...data.keyTakeaways, ""])}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#0f5960]/30 px-3 py-1.5 text-xs font-semibold text-[#0f5960] transition hover:bg-[#edf5f4]"
                  >
                    <Plus size={13} /> Add takeaway
                  </button>
                </div>
              </Field>

              {/* FAQs (AEO + FAQPage Schema) */}
              <Field
                label="FAQs (AEO + FAQPage JSON-LD Schema)"
                hint="Automatically emits Google FAQPage structured data and interactive accordions."
              >
                <div className="space-y-3">
                  {data.faqSchema.map((faq, i) => (
                    <div
                      key={i}
                      className="relative rounded-xl border border-[#0f5960]/15 bg-[#f8fbfa] p-3.5"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          set("faqSchema")(data.faqSchema.filter((_, idx) => idx !== i))
                        }
                        className="absolute right-3 top-3 rounded-lg p-1 text-[#8aa2a6] hover:bg-red-50 hover:text-red-600"
                        aria-label="Remove FAQ"
                      >
                        <Trash2 size={14} />
                      </button>
                      <div className="space-y-2.5 pr-7">
                        <Input
                          value={faq.question}
                          onChange={(e) =>
                            set("faqSchema")(
                              data.faqSchema.map((f, idx) =>
                                idx === i ? { ...f, question: e.target.value } : f,
                              ),
                            )
                          }
                          placeholder={`Question ${i + 1} (e.g., How does Next.js SSR help SEO?)`}
                        />
                        <Textarea
                          rows={2}
                          value={faq.answer}
                          onChange={(e) =>
                            set("faqSchema")(
                              data.faqSchema.map((f, idx) =>
                                idx === i ? { ...f, answer: e.target.value } : f,
                              ),
                            )
                          }
                          placeholder="Clear, concise answer (2–3 sentences)..."
                        />
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      set("faqSchema")([...data.faqSchema, { question: "", answer: "" }])
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#0f5960]/30 px-3 py-1.5 text-xs font-semibold text-[#0f5960] transition hover:bg-[#edf5f4]"
                  >
                    <HelpCircle size={13} /> Add FAQ item
                  </button>
                </div>
              </Field>
            </div>
          </section>

          {/* 4. Collapsible SEO, Social & Advanced Schema */}
          <section className="overflow-hidden rounded-2xl border border-[#0f5960]/15 bg-white shadow-xs">
            <button
              type="button"
              onClick={() => setSeoOpen((v) => !v)}
              className="flex w-full items-center justify-between px-5 py-4 text-left transition hover:bg-[#f8fbfa] sm:px-6"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#edf5f4] text-[#0f5960]">
                  <Search size={16} />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[#123f46]">
                    SEO Meta, Keywords & Advanced Schema
                  </h2>
                  <p className="text-xs text-[#5d7679]">
                    Optional overrides — Meta Title, Description, Canonical & Social cards auto-fill if left blank.
                  </p>
                </div>
              </div>
              {seoOpen ? (
                <ChevronUp size={18} className="text-[#5d7679]" />
              ) : (
                <ChevronDown size={18} className="text-[#5d7679]" />
              )}
            </button>

            {seoOpen && (
              <div className="space-y-5 border-t border-[#0f5960]/10 p-5 sm:p-6">
                {/* SERP Preview */}
                <div className="rounded-xl border border-[#0f5960]/15 bg-[#f8fbfa] p-4">
                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#5d7679]">
                    Google SERP Preview
                  </p>
                  <p className="truncate text-xs text-[#0f5960]">
                    {data.canonicalUrl ||
                      `https://www.kraviona.com/${categoryPrefix}/${data.slug || "your-post-slug"}`}
                  </p>
                  <p className="mt-0.5 truncate text-base font-semibold text-[#123f46]">
                    {data.metaTitle || data.title || "Your SEO meta title appears here"}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-[#4f6b6f]">
                    {data.metaDescription ||
                      data.excerpt ||
                      "Your meta description appears here (140–160 characters ideal)."}
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Meta Title (50–60 chars)">
                    <Input
                      value={data.metaTitle}
                      onChange={(e) => set("metaTitle")(e.target.value)}
                      placeholder={data.title || "Auto-uses Post Title"}
                    />
                    <CharBar value={data.metaTitle} min={30} ideal={60} max={100} />
                  </Field>

                  <Field label="Focus Keywords" hint="Press Enter or paste comma-separated terms">
                    <TagInput
                      tags={data.focusKeywords}
                      setTags={set("focusKeywords")}
                      placeholder="nextjs seo, technical seo..."
                    />
                  </Field>
                </div>

                <Field label="Meta Description (140–160 chars)">
                  <Textarea
                    rows={2}
                    value={data.metaDescription}
                    onChange={(e) => set("metaDescription")(e.target.value)}
                    placeholder={data.excerpt || "Auto-uses Summary / Excerpt"}
                  />
                  <CharBar value={data.metaDescription} min={100} ideal={160} max={200} />
                </Field>

                {/* Sub-accordion for rarely touched fields */}
                <div className="rounded-xl border border-[#0f5960]/12 bg-[#f8fbfa]">
                  <button
                    type="button"
                    onClick={() => setAdvancedOpen((v) => !v)}
                    className="flex w-full items-center justify-between px-4 py-3 text-xs font-bold text-[#0f5960]"
                  >
                    <span>Advanced Schema, E-E-A-T Sources, Social Cards & Indexing</span>
                    {advancedOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  </button>

                  {advancedOpen && (
                    <div className="space-y-5 border-t border-[#0f5960]/10 p-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Canonical URL" hint="Auto-generated if left blank">
                          <Input
                            type="url"
                            value={data.canonicalUrl}
                            onChange={(e) => set("canonicalUrl")(e.target.value)}
                            placeholder={`https://www.kraviona.com/${categoryPrefix}/${data.slug || "slug"}`}
                          />
                        </Field>
                        <Field label="Primary Topic Cluster" hint="Defaults to Category slug">
                          <Input
                            value={data.primaryTopicCluster}
                            onChange={(e) => set("primaryTopicCluster")(e.target.value)}
                            placeholder={categoryPrefix}
                          />
                        </Field>
                        <Field label="Schema Type">
                          <select
                            value={data.schemaType}
                            onChange={(e) => set("schemaType")(e.target.value)}
                            className="h-10 w-full rounded-xl border border-[#0f5960]/20 bg-white px-3 text-sm text-[#123f46] outline-none focus:border-[#0f5960]"
                          >
                            <option value="BlogPosting">BlogPosting</option>
                            <option value="Article">Article</option>
                            <option value="NewsArticle">NewsArticle</option>
                            <option value="HowTo">HowTo</option>
                            <option value="FAQPage">FAQPage</option>
                          </select>
                        </Field>
                        <Field label="Language">
                          <select
                            value={data.language}
                            onChange={(e) => set("language")(e.target.value)}
                            className="h-10 w-full rounded-xl border border-[#0f5960]/20 bg-white px-3 text-sm text-[#123f46] outline-none focus:border-[#0f5960]"
                          >
                            <option value="en">English (en)</option>
                            <option value="hi">Hindi (hi)</option>
                            <option value="es">Spanish (es)</option>
                            <option value="fr">French (fr)</option>
                            <option value="de">German (de)</option>
                          </select>
                        </Field>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Semantic / LSI Keywords">
                          <TagInput
                            tags={data.semanticKeywords}
                            setTags={set("semanticKeywords")}
                            placeholder="Related entities..."
                          />
                        </Field>
                        <Field label="Supporting Topic Clusters">
                          <TagInput
                            tags={data.supportingTopicClusters}
                            setTags={set("supportingTopicClusters")}
                            placeholder="Secondary clusters..."
                          />
                        </Field>
                      </div>

                      {/* E-E-A-T Sources */}
                      <Field label="Sources & Citations (E-E-A-T)">
                        <div className="space-y-2">
                          {data.sources.map((src, i) => (
                            <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                              <Input
                                value={src.name || ""}
                                onChange={(e) =>
                                  set("sources")(
                                    data.sources.map((s, idx) =>
                                      idx === i ? { ...s, name: e.target.value } : s,
                                    ),
                                  )
                                }
                                placeholder="Source name (e.g., Google Search Central)"
                              />
                              <Input
                                type="url"
                                value={src.url || ""}
                                onChange={(e) =>
                                  set("sources")(
                                    data.sources.map((s, idx) =>
                                      idx === i ? { ...s, url: e.target.value } : s,
                                    ),
                                  )
                                }
                                placeholder="https://..."
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  set("sources")(data.sources.filter((_, idx) => idx !== i))
                                }
                                className="rounded-lg px-2 text-[#8aa2a6] hover:text-red-600"
                              >
                                <X size={15} />
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              set("sources")([...data.sources, { name: "", url: "", publishedDate: "" }])
                            }
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f5960] hover:underline"
                          >
                            <Plus size={13} /> Add citation source
                          </button>
                        </div>
                      </Field>

                      {/* Optional Hero Banner & Video */}
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Custom Hero Banner (Optional)">
                          <ImageUploader
                            imageLabel="Banner image"
                            value={data.bannerImage.url}
                            onChange={setNested("bannerImage", "url")}
                          />
                        </Field>
                        <Field label="Custom OG Title / Social Override">
                          <div className="space-y-2">
                            <Input
                              value={data.ogTitle}
                              onChange={(e) => set("ogTitle")(e.target.value)}
                              placeholder="OG Title (auto-falls back to Meta Title)"
                            />
                            <Input
                              value={data.ogDescription}
                              onChange={(e) => set("ogDescription")(e.target.value)}
                              placeholder="OG Description (auto-falls back)"
                            />
                            <Input
                              value={data.videoEmbedded.videoUrl}
                              onChange={(e) =>
                                setData((p) => ({
                                  ...p,
                                  videoEmbedded: {
                                    ...p.videoEmbedded,
                                    hasVideo: Boolean(e.target.value.trim()),
                                    videoUrl: e.target.value,
                                  },
                                }))
                              }
                              placeholder="Optional YouTube Embed URL"
                            />
                          </div>
                        </Field>
                      </div>

                      <div className="grid gap-4 pt-2 sm:grid-cols-2">
                        <Toggle
                          checked={data.isCommentEnabled}
                          onChange={set("isCommentEnabled")}
                          label="Enable comments"
                        />
                        <Toggle
                          checked={data.isAccessibleForFree}
                          onChange={set("isAccessibleForFree")}
                          label="Accessible for free (Schema)"
                        />
                        <Toggle
                          checked={data.isNoIndex}
                          onChange={set("isNoIndex")}
                          label="noindex (hide from Google)"
                        />
                        <Toggle
                          checked={data.isNoFollow}
                          onChange={set("isNoFollow")}
                          label="nofollow outbound links"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* RIGHT SIDEBAR */}
        <aside className="space-y-5 lg:sticky lg:top-20 lg:h-fit">
          {/* 1. Publish Card */}
          <section className="rounded-2xl border border-[#0f5960]/15 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-bold text-[#123f46]">Publish</h2>
            <div className="mt-3 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5d7679]">Status</label>
                <select
                  value={data.status}
                  onChange={(e) => set("status")(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#0f5960]/20 bg-white px-3 text-sm font-semibold text-[#123f46] outline-none focus:border-[#0f5960]"
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="scheduled">Scheduled</option>
                </select>
              </div>

              {data.status === "scheduled" && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#5d7679]">
                    Schedule Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    value={data.scheduledAt}
                    onChange={(e) => set("scheduledAt")(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#0f5960]/20 bg-white px-3 text-sm text-[#123f46] outline-none focus:border-[#0f5960]"
                  />
                  {errors.scheduledAt && (
                    <p className="mt-1 text-xs font-medium text-red-600">{errors.scheduledAt}</p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleSubmit("draft")}
                  disabled={loading}
                  className="h-10 rounded-xl border border-[#0f5960]/20 bg-white text-xs font-bold text-[#123f46] transition hover:bg-[#f8fbfa] disabled:opacity-50"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleSubmit(data.status === "scheduled" ? "scheduled" : "published")
                  }
                  disabled={loading}
                  className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#d85e3d] text-xs font-bold text-white shadow-xs transition hover:bg-[#b94b31] disabled:opacity-50"
                >
                  {loading && <Loader2 size={14} className="animate-spin" />}
                  {data.status === "scheduled" ? "Schedule" : isEdit ? "Update" : "Publish"}
                </button>
              </div>
            </div>
          </section>

          {/* 2. Live SEO · GEO · AEO Score Card */}
          <section className="rounded-2xl border border-[#0f5960]/15 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#123f46]">SEO · GEO · AEO Score</h2>
              <span className={cx("rounded-full px-2.5 py-0.5 text-xs font-black", scoreTone)}>
                {seoReport.score}/100
              </span>
            </div>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#edf5f4]">
              <div
                className="h-full rounded-full bg-[#0f5960] transition-all duration-300"
                style={{ width: `${seoReport.score}%` }}
              />
            </div>

            <ul className="mt-3.5 space-y-2">
              {seoReport.checks.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-2 text-[#36575b]">
                    <span
                      className={cx(
                        "h-2 w-2 shrink-0 rounded-full",
                        item.ok ? "bg-[#0f5960]" : "bg-[#dce6e5]",
                      )}
                    />
                    <span className={item.ok ? "font-medium text-[#123f46]" : "text-[#5d7679]"}>
                      {item.label}
                    </span>
                  </span>
                  <span className="rounded bg-[#f8fbfa] px-1.5 py-0.5 text-[10px] font-bold text-[#5d7679]">
                    {item.pillar}
                  </span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={handleAutoFillSeoAeo}
              className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#0f5960]/25 bg-[#edf5f4] py-2 text-xs font-bold text-[#0f5960] transition hover:bg-[#dcebea]"
            >
              <Wand2 size={13} /> Auto-Fill Missing SEO/AEO
            </button>
          </section>

          {/* 3. Featured Image Card */}
          <section className="rounded-2xl border border-[#0f5960]/15 bg-white p-5 shadow-xs">
            <h2 className="mb-3 text-sm font-bold text-[#123f46]">
              Featured Image <span className="text-[#d85e3d]">*</span>
            </h2>
            <ImageUploader
              value={data.featuredImage.url}
              onChange={setNested("featuredImage", "url")}
            />
            {errors.featuredImageUrl && (
              <p className="mt-2 flex items-center gap-1 text-xs font-medium text-red-600">
                <AlertCircle size={12} /> {errors.featuredImageUrl}
              </p>
            )}
            <div className="mt-3">
              <label className="mb-1 block text-xs font-semibold text-[#5d7679]">
                Alt Text (SEO & Accessibility)
              </label>
              <Input
                value={data.featuredImage.altText}
                onChange={(e) => setNested("featuredImage", "altText")(e.target.value)}
                placeholder="Defaults to focus keyword or title"
              />
            </div>
          </section>

          {/* 4. Tags Card */}
          <section className="rounded-2xl border border-[#0f5960]/15 bg-white p-5 shadow-xs">
            <h2 className="mb-2 text-sm font-bold text-[#123f46]">Tags</h2>
            <TagInput
              tags={data.tags}
              setTags={set("tags")}
              placeholder="seo, nextjs, ai-agents"
            />
          </section>
        </aside>
      </div>

      {/* ── Quick Paste Full Draft Modal ── */}
      {smartPasteOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Quick Paste Draft"
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#0f5960]/20 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#0f5960]/12 bg-[#f8fbfa] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#dcebea] text-[#0f5960]">
                  <ClipboardPaste size={16} />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#123f46]">
                    Quick Paste & Auto-Fill Entire Post
                  </h3>
                  <p className="text-xs text-[#5d7679]">
                    Paste from ChatGPT, Claude, Gemini, Google Docs, or Markdown — auto-extracts Title, Summary, Body, Takeaways & FAQs.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSmartPasteOpen(false)}
                className="rounded-lg p-1.5 text-[#5d7679] hover:bg-[#dcebea]"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-5">
              <textarea
                rows={12}
                value={smartPasteText}
                onChange={(e) => setSmartPasteText(e.target.value)}
                placeholder={`Paste your full blog draft here...\n\nSupports:\n• # Title or Title: ...\n• Quick Answer: ...\n• Key Takeaways:\n  - Point 1\n  - Point 2\n• ## Headings, **bold**, lists, code, tables\n• FAQ:\n  Q: Question?\n  A: Answer...`}
                className="w-full rounded-xl border border-[#0f5960]/20 bg-white p-3.5 text-sm leading-relaxed text-[#123f46] outline-none focus:border-[#0f5960]"
                autoFocus
              />
              <div className="mt-4 flex items-center justify-between gap-3">
                <span className="text-xs text-[#5d7679]">
                  Existing filled fields won&apos;t be overwritten (except article body).
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSmartPasteOpen(false)}
                    className="rounded-xl border border-[#0f5960]/20 px-4 py-2 text-xs font-semibold text-[#36575b] hover:bg-[#edf5f4]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleApplySmartPaste}
                    disabled={!smartPasteText.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#d85e3d] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#b94b31] disabled:opacity-50"
                  >
                    <Wand2 size={13} /> Apply to Post
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
