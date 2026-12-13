"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import {
  AlertCircle,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  Edit3,
  FileText,
  HelpCircle,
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
} from "@/components/ui";

const toDateTimeLocalValue = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
};

const Toggle = ({ checked, onChange, label, description }) => (
  <label className="flex cursor-pointer items-start gap-2.5">
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors ${
        checked ? "bg-[#0F5E63]" : "bg-[#CFD5D2]"
      }`}
    >
      <span
        className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow-2xs transition-transform ${
          checked ? "translate-x-4" : "translate-x-0"
        }`}
      />
    </button>
    {(label || description) && (
      <div>
        {label && <p className="text-[13px] font-medium text-[#17211F]">{label}</p>}
        {description && <p className="text-[12px] text-[#5C6865]">{description}</p>}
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
      className="flex min-h-[38px] cursor-text flex-wrap items-center gap-1.5 rounded-[6px] border border-[#E4E7E5] bg-white px-2.5 py-1.5 transition-colors focus-within:border-[#0F5E63]"
      onClick={(e) => e.currentTarget.querySelector("input")?.focus()}
    >
      {tags.map((tag, i) => (
        <span
          key={`${tag}-${i}`}
          className="inline-flex items-center gap-1 rounded-[4px] border border-[#E4E7E5] bg-[#F7F8F7] px-2 py-0.5 text-[12px] font-medium text-[#17211F]"
        >
          {tag}
          <button
            type="button"
            onClick={() => setTags(tags.filter((_, idx) => idx !== i))}
            className="text-[#5C6865] hover:text-[#B91C1C]"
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
        className="min-w-[110px] flex-1 bg-transparent py-0.5 text-[13px] text-[#17211F] outline-none placeholder:text-[#76827F]"
      />
    </div>
  );
};

const CharBar = ({ value, min, ideal, max }) => {
  const len = value?.length ?? 0;
  const pct = Math.min((len / max) * 100, 100);
  const color =
    len === 0
      ? "#76827F"
      : len < min
        ? "#D97706"
        : len <= ideal
          ? "#0F5E63"
          : len <= max
            ? "#D97706"
            : "#B91C1C";
  const label =
    len === 0
      ? "Auto-filled on save"
      : len < min
        ? "Short"
        : len <= ideal
          ? "Ideal"
          : len <= max
            ? "Long"
            : "Too long";

  return (
    <div className="space-y-1">
      <div className="h-1 overflow-hidden rounded-full bg-[#F2F4F3]">
        <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, background: color }} />
      </div>
      <div className="flex justify-between text-[11px]">
        <span className="font-medium" style={{ color }}>{label}</span>
        <span className="tabular-nums text-[#5C6865]">{len}/{max}</span>
      </div>
    </div>
  );
};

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
export default function CreatePost({ mode = "create", postId }) {
  const router = useRouter();
  const isEdit = mode === "edit";
  const [data, setData] = useState(() => getInitialData());
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(getInitialData()));
  const [categories, setCategories] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(isEdit);
  const [loadError, setLoadError] = useState("");
  const [editingSlug, setEditingSlug] = useState(false);
  const [seoOpen, setSeoOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [smartPasteOpen, setSmartPasteOpen] = useState(false);
  const [smartPasteText, setSmartPasteText] = useState("");
  const isSlugManuallyEdited = useRef(false);

  const isDirty = useMemo(() => JSON.stringify(data) !== savedSnapshot, [data, savedSnapshot]);

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/categories`)
      .then((r) => r.json())
      .then((j) => setCategories(j.data || []))
      .catch(() => {});
  }, []);

  const loadPost = useCallback(async () => {
    if (!isEdit || !postId) return;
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
      isSlugManuallyEdited.current = true;
      const normalized = normalizePostForForm(json.data || {});
      setData(normalized);
      setSavedSnapshot(JSON.stringify(normalized));
    } catch (err) {
      setLoadError(err.message || "Failed to load post");
    } finally {
      setInitializing(false);
    }
  }, [isEdit, postId]);

  useEffect(() => {
    const timeout = window.setTimeout(loadPost, 0);
    return () => window.clearTimeout(timeout);
  }, [loadPost]);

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
    toast.success("SEO, GEO & AEO fields auto-filled from your post.");
  };

  const handleDiscard = () => {
    try {
      const parsed = JSON.parse(savedSnapshot);
      setData(parsed);
      setErrors({});
      toast.info("Changes discarded.");
    } catch {
      // ignore parse fallback
    }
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
    toast.success("Pasted draft applied.");
  };

  const handleSubmit = useCallback(
    async (submitStatus) => {
      let workingData = data;
      const plainBody = stripHtml(data.content);
      if (!data.excerpt.trim() && plainBody.length >= 10) {
        workingData = { ...data, excerpt: plainBody.slice(0, 195).trim() };
        setData(workingData);
      }

      const errs = validate(workingData, submitStatus);
      setErrors(errs);
      if (Object.keys(errs).length > 0) {
        toast.error("Please fill the highlighted required fields.");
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
        toast.success(
          submitStatus === "published"
            ? "Post published."
            : submitStatus === "scheduled"
              ? "Post scheduled."
              : "Draft saved.",
        );

        if (isEdit && json.data) {
          const normalized = normalizePostForForm(json.data);
          setData(normalized);
          setSavedSnapshot(JSON.stringify(normalized));
        } else if (!isEdit) {
          const fresh = getInitialData();
          setData(fresh);
          setSavedSnapshot(JSON.stringify(fresh));
          isSlugManuallyEdited.current = false;
          window.setTimeout(() => router.push("/blog"), 500);
        }
      } catch (err) {
        toast.error(err.message || "Something went wrong.");
      } finally {
        setLoading(false);
      }
    },
    [categoryPrefix, data, isEdit, postId, router],
  );

  if (initializing) {
    return (
      <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-6 sm:px-6">
        <SkeletonBlock className="h-12 w-full" />
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-4">
            <SkeletonBlock className="h-44 w-full" />
            <SkeletonBlock className="h-96 w-full" />
          </div>
          <div className="space-y-4">
            <SkeletonBlock className="h-40 w-full" />
            <SkeletonBlock className="h-48 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <ErrorState
          title="Could not load post"
          message={loadError}
          onRetry={loadPost}
        />
      </div>
    );
  }

  const scoreVariant =
    seoReport.score >= 80 ? "success" : seoReport.score >= 55 ? "warning" : "danger";

  return (
    <div className="post-editor-page flex min-h-[calc(100dvh-3.5rem)] flex-col">
      <PageHeader
        title={data.title.trim() || (isEdit ? "Edit Post" : "Create Post")}
        meta={<StatusBadge status={data.status} dot />}
        description={`${seoReport.wordCount} words · ${readingTime} min read · SEO/GEO/AEO ${seoReport.score}/100`}
        actions={
          <>
            <Link
              href="/blog"
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[#E4E7E5] bg-white px-3 text-[13px] font-medium text-[#17211F] transition-colors hover:bg-[#F7F8F7]"
            >
              <ArrowLeft size={14} />
              <span>All posts</span>
            </Link>
            <Button variant="secondary" onClick={() => setSmartPasteOpen(true)}>
              <ClipboardPaste size={14} />
              <span>Quick paste</span>
            </Button>
            <Button
              variant="secondary"
              onClick={() => handleSubmit("draft")}
              disabled={loading}
            >
              <Save size={14} />
              <span>Save draft</span>
            </Button>
            <Button
              variant="primary"
              onClick={() =>
                handleSubmit(data.status === "scheduled" ? "scheduled" : "published")
              }
              disabled={loading}
            >
              {loading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              <span>
                {loading
                  ? "Saving..."
                  : data.status === "scheduled"
                    ? "Schedule"
                    : isEdit
                      ? "Update & publish"
                      : "Publish post"}
              </span>
            </Button>
          </>
        }
      />
      <div className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          {/* LEFT COLUMN */}
          <div className="min-w-0 space-y-5">
            {/* 1. Core Post Details */}
            <Panel bodyClassName="space-y-4 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      setData((p) => ({
                        ...p,
                        contentType: "blog",
                        schemaType: p.schemaType === "NewsArticle" ? "BlogPosting" : p.schemaType,
                      }))
                    }
                    className={`inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors ${
                      (data.contentType || "blog") === "blog"
                        ? "bg-white text-[#17211F] shadow-2xs"
                        : "text-[#5C6865] hover:text-[#17211F]"
                    }`}
                  >
                    <FileText size={13} /> Blog post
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
                    className={`inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors ${
                      data.contentType === "news"
                        ? "bg-white text-[#17211F] shadow-2xs"
                        : "text-[#5C6865] hover:text-[#17211F]"
                    }`}
                  >
                    <Newspaper size={13} /> Tech news
                  </button>
                </div>

                <span className="text-[12px] text-[#5C6865]">
                  URL:{" "}
                  <span className="font-mono text-[#17211F]">
                    kraviona.com/{categoryPrefix}/{data.slug || "your-slug"}
                  </span>
                </span>
              </div>

              <Field
                label="Post title"
                required
                error={errors.title}
                hint={`${data.title.length}/200`}
              >
                <Input
                  value={data.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="Write a clear, keyword-rich headline..."
                  maxLength={200}
                  error={Boolean(errors.title)}
                  className="h-10 text-[15px] font-semibold"
                />
              </Field>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] px-3 py-2 text-[12px]">
                <div className="flex min-w-0 flex-1 items-center gap-1.5">
                  <span className="font-medium text-[#5C6865]">Slug:</span>
                  {editingSlug ? (
                    <input
                      type="text"
                      value={data.slug}
                      onChange={(e) => {
                        isSlugManuallyEdited.current = true;
                        set("slug")(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                      }}
                      className="h-7 flex-1 rounded-[4px] border border-[#CFD5D2] bg-white px-2 font-mono text-[12px] text-[#17211F] outline-none focus:border-[#0F5E63]"
                      placeholder="your-post-slug"
                    />
                  ) : (
                    <span className="truncate font-mono text-[#0F5E63]">
                      /{categoryPrefix}/{data.slug || "auto-generated-from-title"}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingSlug((v) => !v)}
                    className="inline-flex items-center gap-1 font-medium text-[#0F5E63] hover:underline"
                  >
                    <Edit3 size={12} /> {editingSlug ? "Done" : "Edit"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      isSlugManuallyEdited.current = false;
                      set("slug")(generateSlug(data.title));
                    }}
                    className="inline-flex items-center gap-1 font-medium text-[#5C6865] hover:text-[#17211F]"
                    title="Regenerate from title"
                  >
                    <RotateCcw size={12} /> Reset
                  </button>
                </div>
              </div>
              {errors.slug && <p className="text-[12px] text-[#B91C1C]">{errors.slug}</p>}

              <Field
                label="Summary / Excerpt"
                required
                error={errors.excerpt}
                hint={`${data.excerpt.length}/300`}
              >
                <Textarea
                  rows={2}
                  maxLength={300}
                  value={data.excerpt}
                  onChange={(e) => set("excerpt")(e.target.value)}
                  placeholder="2-sentence summary shown on blog cards and used as default Meta Description."
                  error={Boolean(errors.excerpt)}
                />
              </Field>
            </Panel>

            {/* 2. Article Editor */}
            <Panel
              title="Article content"
              description="Use H2 headings to auto-generate the table of contents."
              bodyClassName="p-4"
            >
              <div className={errors.content ? "rounded-[8px] ring-1 ring-[#B91C1C]" : ""}>
                <TiptapEditor value={data.content} onChange={set("content")} />
              </div>
              {errors.content && (
                <p className="mt-2 flex items-center gap-1 text-[12px] text-[#B91C1C]">
                  <AlertCircle size={12} /> {errors.content}
                </p>
              )}
            </Panel>

            {/* 3. AEO & GEO Optimization */}
            <Panel
              title="AEO & GEO optimization"
              description="Direct snippet answer, citable takeaways, and FAQPage structured data."
              action={
                <Button variant="secondary" size="sm" onClick={handleAutoFillSeoAeo}>
                  <Wand2 size={13} />
                  <span>Auto-fill from content</span>
                </Button>
              }
              bodyClassName="space-y-5 p-4 sm:p-5"
            >
              <Field label="Quick answer (AEO)" hint="40–60 words ideal">
                <Textarea
                  rows={2}
                  maxLength={600}
                  value={data.quickAnswer}
                  onChange={(e) => set("quickAnswer")(e.target.value)}
                  placeholder="Directly answer the main question in 1–2 crisp sentences..."
                />
              </Field>

              <Field label="Key takeaways (GEO)" hint="Paste multi-line bullets to auto-split">
                <div className="space-y-2">
                  {data.keyTakeaways.map((item, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="tabular-nums flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-[#E4E7E5] bg-[#F7F8F7] text-[12px] font-medium text-[#5C6865]">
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
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] text-[#5C6865] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                        aria-label="Remove takeaway"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => set("keyTakeaways")([...data.keyTakeaways, ""])}
                  >
                    <Plus size={13} />
                    <span>Add takeaway</span>
                  </Button>
                </div>
              </Field>

              <Field label="FAQs (FAQPage JSON-LD schema)" hint="Auto-emits FAQ schema on public page">
                <div className="space-y-3">
                  {data.faqSchema.map((faq, i) => (
                    <div key={i} className="relative rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-3">
                      <button
                        type="button"
                        onClick={() =>
                          set("faqSchema")(data.faqSchema.filter((_, idx) => idx !== i))
                        }
                        className="absolute right-2.5 top-2.5 rounded-[4px] p-1 text-[#5C6865] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                        aria-label="Remove FAQ"
                      >
                        <Trash2 size={14} />
                      </button>
                      <div className="space-y-2 pr-8">
                        <Input
                          value={faq.question}
                          onChange={(e) =>
                            set("faqSchema")(
                              data.faqSchema.map((f, idx) =>
                                idx === i ? { ...f, question: e.target.value } : f,
                              ),
                            )
                          }
                          placeholder={`Question ${i + 1}`}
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
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      set("faqSchema")([...data.faqSchema, { question: "", answer: "" }])
                    }
                  >
                    <HelpCircle size={13} />
                    <span>Add FAQ item</span>
                  </Button>
                </div>
              </Field>
            </Panel>
            {/* 4. Collapsible SEO Meta, Keywords & Advanced Schema */}
            <section className="overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-white">
              <button
                type="button"
                onClick={() => setSeoOpen((v) => !v)}
                className="flex w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-[#F7F8F7]"
              >
                <div className="flex items-center gap-2.5">
                  <Search size={15} className="text-[#0F5E63]" />
                  <div>
                    <h2 className="text-[14px] font-semibold text-[#17211F]">
                      SEO meta, keywords &amp; schema
                    </h2>
                    <p className="text-[12px] text-[#5C6865]">
                      Meta title, description, canonical, E-E-A-T citations, social cards, and indexing flags.
                    </p>
                  </div>
                </div>
                {seoOpen ? (
                  <ChevronUp size={16} className="text-[#5C6865]" />
                ) : (
                  <ChevronDown size={16} className="text-[#5C6865]" />
                )}
              </button>

              {seoOpen && (
                <div className="space-y-4 border-t border-[#E4E7E5] p-4 sm:p-5">
                  <div className="rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-3.5">
                    <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.06em] text-[#5C6865]">
                      Google SERP preview
                    </p>
                    <p className="truncate font-mono text-[12px] text-[#0F5E63]">
                      {data.canonicalUrl ||
                        `https://www.kraviona.com/${categoryPrefix}/${data.slug || "your-post-slug"}`}
                    </p>
                    <p className="mt-0.5 truncate text-[15px] font-semibold text-[#17211F]">
                      {data.metaTitle || data.title || "Your SEO meta title appears here"}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[12px] text-[#5C6865]">
                      {data.metaDescription ||
                        data.excerpt ||
                        "Your meta description appears here (140–160 characters ideal)."}
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Meta title (50–60 chars)">
                      <Input
                        value={data.metaTitle}
                        onChange={(e) => set("metaTitle")(e.target.value)}
                        placeholder={data.title || "Auto-uses Post Title"}
                      />
                      <CharBar value={data.metaTitle} min={30} ideal={60} max={100} />
                    </Field>

                    <Field label="Focus keywords" hint="Enter or comma-separated">
                      <TagInput
                        tags={data.focusKeywords}
                        setTags={set("focusKeywords")}
                        placeholder="nextjs seo, technical seo..."
                      />
                    </Field>
                  </div>

                  <Field label="Meta description (140–160 chars)">
                    <Textarea
                      rows={2}
                      value={data.metaDescription}
                      onChange={(e) => set("metaDescription")(e.target.value)}
                      placeholder={data.excerpt || "Auto-uses Summary / Excerpt"}
                    />
                    <CharBar value={data.metaDescription} min={100} ideal={160} max={200} />
                  </Field>

                  <div className="rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7]">
                    <button
                      type="button"
                      onClick={() => setAdvancedOpen((v) => !v)}
                      className="flex w-full items-center justify-between px-3.5 py-2.5 text-[12px] font-medium text-[#0F5E63]"
                    >
                      <span>Advanced schema, E-E-A-T sources, social cards &amp; indexing</span>
                      {advancedOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                    </button>

                    {advancedOpen && (
                      <div className="space-y-4 border-t border-[#E4E7E5] bg-white p-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                          <Field label="Canonical URL" hint="Auto-generated if blank">
                            <Input
                              type="url"
                              value={data.canonicalUrl}
                              onChange={(e) => set("canonicalUrl")(e.target.value)}
                              placeholder={`https://www.kraviona.com/${categoryPrefix}/${data.slug || "slug"}`}
                            />
                          </Field>
                          <Field label="Primary topic cluster" hint="Defaults to category slug">
                            <Input
                              value={data.primaryTopicCluster}
                              onChange={(e) => set("primaryTopicCluster")(e.target.value)}
                              placeholder={categoryPrefix}
                            />
                          </Field>
                          <Field label="Schema type">
                            <Select value={data.schemaType} onChange={(e) => set("schemaType")(e.target.value)}>
                              <option value="BlogPosting">BlogPosting</option>
                              <option value="Article">Article</option>
                              <option value="NewsArticle">NewsArticle</option>
                              <option value="HowTo">HowTo</option>
                              <option value="FAQPage">FAQPage</option>
                            </Select>
                          </Field>
                          <Field label="Language">
                            <Select value={data.language} onChange={(e) => set("language")(e.target.value)}>
                              <option value="en">English (en)</option>
                              <option value="hi">Hindi (hi)</option>
                              <option value="es">Spanish (es)</option>
                              <option value="fr">French (fr)</option>
                              <option value="de">German (de)</option>
                            </Select>
                          </Field>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                          <Field label="Semantic / LSI keywords">
                            <TagInput
                              tags={data.semanticKeywords}
                              setTags={set("semanticKeywords")}
                              placeholder="Related entities..."
                            />
                          </Field>
                          <Field label="Supporting topic clusters">
                            <TagInput
                              tags={data.supportingTopicClusters}
                              setTags={set("supportingTopicClusters")}
                              placeholder="Secondary clusters..."
                            />
                          </Field>
                        </div>

                        <Field label="Sources & citations (E-E-A-T)">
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
                                  className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] text-[#5C6865] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            ))}
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                set("sources")([...data.sources, { name: "", url: "", publishedDate: "" }])
                              }
                            >
                              <Plus size={13} />
                              <span>Add citation source</span>
                            </Button>
                          </div>
                        </Field>

                        <div className="grid gap-4 sm:grid-cols-2">
                          <Field label="Custom hero banner (optional)">
                            <ImageUploader
                              imageLabel="Banner image"
                              value={data.bannerImage.url}
                              onChange={setNested("bannerImage", "url")}
                            />
                          </Field>
                          <div className="space-y-2.5">
                            <Field label="OG title override">
                              <Input
                                value={data.ogTitle}
                                onChange={(e) => set("ogTitle")(e.target.value)}
                                placeholder="Auto-falls back to Meta Title"
                              />
                            </Field>
                            <Field label="OG description override">
                              <Input
                                value={data.ogDescription}
                                onChange={(e) => set("ogDescription")(e.target.value)}
                                placeholder="Auto-falls back to Meta Description"
                              />
                            </Field>
                            <Field label="YouTube embed URL (optional)">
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
                                placeholder="https://youtube.com/..."
                              />
                            </Field>
                          </div>
                        </div>

                        <div className="grid gap-3 border-t border-[#E4E7E5] pt-3 sm:grid-cols-2">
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

          {/* STICKY RIGHT PANEL: Publish, Category, Image, SEO, Tags */}
          <aside className="space-y-4 lg:sticky lg:top-[132px] lg:self-start lg:max-h-[calc(100dvh-204px)] lg:overflow-y-auto kraviona-sidebar-scroll">
            <Panel title="Publish" bodyClassName="space-y-3 p-4">
              <Field label="Status">
                <Select value={data.status} onChange={(e) => set("status")(e.target.value)}>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="scheduled">Scheduled</option>
                </Select>
              </Field>

              {data.status === "scheduled" && (
                <Field label="Schedule date & time" error={errors.scheduledAt}>
                  <Input
                    type="datetime-local"
                    value={data.scheduledAt}
                    onChange={(e) => set("scheduledAt")(e.target.value)}
                    error={Boolean(errors.scheduledAt)}
                  />
                </Field>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <Button variant="secondary" onClick={() => handleSubmit("draft")} disabled={loading}>
                  Save draft
                </Button>
                <Button
                  variant="primary"
                  onClick={() => handleSubmit(data.status === "scheduled" ? "scheduled" : "published")}
                  disabled={loading}
                >
                  {loading && <Loader2 size={13} className="animate-spin" />}
                  <span>
                    {data.status === "scheduled" ? "Schedule" : isEdit ? "Update" : "Publish"}
                  </span>
                </Button>
              </div>
            </Panel>

            <Panel title="Category" bodyClassName="p-4">
              <Field required error={errors.category}>
                <Select
                  aria-label="Category"
                  value={data.category}
                  onChange={(e) => set("category")(e.target.value)}
                  error={Boolean(errors.category)}
                >
                  <option value="">Select category…</option>
                  {categories.map((c) => (
                    <option key={c._id || c.slug || c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </Panel>

            <Panel
              title="Featured image"
              action={<span className="text-[11px] font-medium text-[#B91C1C]">Required</span>}
              bodyClassName="space-y-3 p-4"
            >
              <ImageUploader
                value={data.featuredImage.url}
                onChange={setNested("featuredImage", "url")}
              />
              {errors.featuredImageUrl && (
                <p className="flex items-center gap-1 text-[12px] text-[#B91C1C]">
                  <AlertCircle size={12} /> {errors.featuredImageUrl}
                </p>
              )}
              <Field label="Alt text">
                <Input
                  value={data.featuredImage.altText}
                  onChange={(e) => setNested("featuredImage", "altText")(e.target.value)}
                  placeholder="Defaults to keyword or title"
                />
              </Field>
            </Panel>

            <Panel
              title="SEO · GEO · AEO"
              action={
                <StatusBadge
                  variant={scoreVariant}
                  label={`${seoReport.score}/100`}
                  className="tabular-nums"
                />
              }
              bodyClassName="space-y-3 p-4"
            >
              <div className="h-1.5 overflow-hidden rounded-full bg-[#F2F4F3]">
                <div
                  className="h-full rounded-full bg-[#0F5E63] transition-all duration-300"
                  style={{ width: `${seoReport.score}%` }}
                />
              </div>

              <ul className="space-y-1.5">
                {seoReport.checks.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="flex items-center gap-2">
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                          item.ok ? "bg-[#16A34A]" : "bg-[#CFD5D2]"
                        }`}
                      />
                      <span className={item.ok ? "text-[#17211F]" : "text-[#5C6865]"}>
                        {item.label}
                      </span>
                    </span>
                    <span className="text-[11px] font-medium text-[#76827F]">
                      {item.pillar}
                    </span>
                  </li>
                ))}
              </ul>

              <Button
                variant="secondary"
                size="sm"
                onClick={handleAutoFillSeoAeo}
                className="w-full"
              >
                <Sparkles size={13} />
                <span>Auto-fill SEO/AEO</span>
              </Button>
            </Panel>

            <Panel title="Tags" bodyClassName="p-4">
              <TagInput
                tags={data.tags}
                setTags={set("tags")}
                placeholder="seo, nextjs, ai-agents"
              />
            </Panel>
          </aside>
        </div>
      </div>

      <StickySaveBar
        dirty={isDirty}
        saving={loading}
        onCancel={handleDiscard}
        onSave={() => handleSubmit(data.status || "draft")}
        saveLabel={isEdit ? "Save changes" : "Save draft"}
      />

      {smartPasteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211F]/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Quick Paste Draft"
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-white shadow-lg">
            <div className="flex items-center justify-between border-b border-[#E4E7E5] bg-[#F7F8F7] px-5 py-3.5">
              <div>
                <h3 className="text-[14px] font-semibold text-[#17211F]">
                  Quick paste &amp; auto-fill post
                </h3>
                <p className="text-[12px] text-[#5C6865]">
                  Paste Markdown or structured draft to extract title, summary, body, takeaways, and FAQs.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSmartPasteOpen(false)}
                className="rounded-[6px] p-1 text-[#5C6865] hover:bg-[#E4E7E5]/60 hover:text-[#17211F]"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-5">
              <textarea
                rows={12}
                value={smartPasteText}
                onChange={(e) => setSmartPasteText(e.target.value)}
                placeholder={`Paste your full blog draft here...\n\nSupports:\n• # Title or Title: ...\n• Quick Answer: ...\n• Key Takeaways:\n  - Point 1\n• ## Headings, **bold**, lists, code, tables\n• FAQ:\n  Q: Question?\n  A: Answer...`}
                className="w-full rounded-[6px] border border-[#E4E7E5] bg-white p-3 text-[13px] leading-relaxed text-[#17211F] outline-none focus:border-[#0F5E63]"
                autoFocus
              />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <span className="text-[12px] text-[#5C6865]">
                  Existing filled fields are preserved (except article body).
                </span>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setSmartPasteOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleApplySmartPaste}
                    disabled={!smartPasteText.trim()}
                  >
                    <Wand2 size={13} />
                    <span>Apply to post</span>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}