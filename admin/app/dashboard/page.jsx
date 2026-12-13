"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  CalendarRange,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Database,
  Eye,
  FileText,
  Images,
  Inbox,
  PenLine,
  RefreshCw,
  SearchCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Frame from "@/components/Frame/Frame";
import { apiRequest, formatCurrency, formatDate } from "@/components/api";
import {
  Button,
  EmptyState,
  ErrorState,
  MetricStripSkeleton,
  PageHeader,
  Panel,
  SkeletonBlock,
  StatusBadge,
} from "@/components/ui";

const PERIODS = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "this-month", label: "This month" },
  { value: "last-month", label: "Last month" },
  { value: "custom", label: "Custom range" },
];

const PIPELINE_COLORS = {
  New: "#0F5E63",
  Contacted: "#1D8A91",
  Qualified: "#2A9D8F",
  Proposal: "#D97706",
  Won: "#15803D",
  Lost: "#94A3B8",
};

const FALLBACK_COLORS = ["#0F5E63", "#1D8A91", "#15803D", "#D97706", "#C9502F", "#64748B"];

const formatNumber = (value) =>
  new Intl.NumberFormat("en-IN").format(Number(value || 0));

const localDateInput = (date = new Date()) => {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
};

const relativeTime = (value) => {
  if (!value) return "—";
  const seconds = Math.max(
    0,
    Math.floor((Date.now() - new Date(value).getTime()) / 1000),
  );
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
};

function computeChange(current, previous) {
  if (typeof previous !== "number" || previous <= 0) return null;
  if (typeof current !== "number") return null;
  return Math.round(((current - previous) / previous) * 100);
}

function RingGauge({
  percent = 0,
  size = 56,
  strokeWidth = 5,
  color = "#0F5E63",
  label,
}) {
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#ECEFED"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500"
        />
      </svg>
      <span className="tabular-nums absolute text-[11px] font-semibold text-[#17211F]">
        {label ?? `${Math.round(clamped)}%`}
      </span>
    </div>
  );
}

function MetricKpiCard({
  title,
  scopeTag,
  value,
  sublabel,
  href,
  linkLabel = "View details",
  icon: Icon,
  accentBg = "bg-[#EBF4F4] text-[#0F5E63]",
  ringPercent,
  ringColor = "#0F5E63",
  ringLabel,
  currentRaw,
  previous,
}) {
  const change = computeChange(currentRaw, previous);
  const displayValue = typeof value === "string" ? value : formatNumber(value);

  return (
    <div className="flex flex-col justify-between rounded-[8px] border border-[#E4E7E5] bg-white p-4 transition-colors hover:border-[#CFD5D2]">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {Icon && (
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] ${accentBg}`}
            >
              <Icon size={16} />
            </span>
          )}
          <div>
            <p className="text-[13px] font-medium text-[#17211F]">{title}</p>
            {scopeTag && (
              <p className="text-[11px] text-[#76827F]">{scopeTag}</p>
            )}
          </div>
        </div>

        {change !== null && (
          <span
            className={`tabular-nums inline-flex items-center gap-0.5 rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium ${
              change >= 0
                ? "bg-[#ECFDF3] text-[#156E3F]"
                : "bg-[#FEF2F2] text-[#B91C1C]"
            }`}
            title={`Previous period: ${formatNumber(previous)}`}
          >
            {change >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
            {change >= 0 ? "+" : ""}
            {change}%
          </span>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="tabular-nums truncate text-[26px] font-semibold leading-tight tracking-[-0.02em] text-[#17211F]">
            {displayValue}
          </div>
          {sublabel && (
            <p className="tabular-nums mt-1 truncate text-[12px] text-[#5C6865]">
              {sublabel}
            </p>
          )}
        </div>

        {typeof ringPercent === "number" && (
          <RingGauge
            percent={ringPercent}
            color={ringColor}
            label={ringLabel}
            size={54}
            strokeWidth={5}
          />
        )}
      </div>

      {href && (
        <div className="mt-3.5 border-t border-[#F0F2F1] pt-2.5">
          <Link
            href={href}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0F5E63] transition-colors hover:text-[#0B474B]"
          >
            <span>{linkLabel}</span>
            <ArrowRight size={12} />
          </Link>
        </div>
      )}
    </div>
  );
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-[6px] border border-[#E4E7E5] bg-white px-3 py-2 text-[12px] shadow-md">
      {label ? <p className="mb-1.5 font-semibold text-[#17211F]">{label}</p> : null}
      <div className="space-y-1">
        {payload.map((entry) => (
          <p
            key={entry.dataKey || entry.name}
            className="tabular-nums flex items-center justify-between gap-4 text-[#5C6865]"
          >
            <span className="flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color || entry.payload?.fill || "#0F5E63" }}
              />
              <span>{entry.name}</span>
            </span>
            <span className="font-semibold text-[#17211F]">
              {formatNumber(entry.value)}
            </span>
          </p>
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [period, setPeriod] = useState("30d");
  const [customStart, setCustomStart] = useState(() =>
    localDateInput(new Date(Date.now() - 29 * 86400000)),
  );
  const [customEnd, setCustomEnd] = useState(() => localDateInput());
  const [insights, setInsights] = useState(null);
  const [overview, setOverview] = useState(null);
  const [timelineMode, setTimelineMode] = useState("content");
  const [chartType, setChartType] = useState("bar");
  const [contentRankMode, setContentRankMode] = useState("posts");
  const [periodMenuOpen, setPeriodMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const periodMenuRef = useRef(null);

  useEffect(() => {
    const closeMenu = (event) => {
      if (event.type === "keydown" && event.key !== "Escape") return;
      if (
        event.type === "mousedown" &&
        periodMenuRef.current?.contains(event.target)
      ) {
        return;
      }
      setPeriodMenuOpen(false);
    };
    document.addEventListener("mousedown", closeMenu);
    document.addEventListener("keydown", closeMenu);
    return () => {
      document.removeEventListener("mousedown", closeMenu);
      document.removeEventListener("keydown", closeMenu);
    };
  }, []);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query =
        period === "custom"
          ? `range=custom&start=${customStart}&end=${customEnd}`
          : `range=${period}`;
      const [insightsRes, dashboardRes] = await Promise.all([
        apiRequest(`/analytics/insights?${query}`),
        apiRequest("/analytics/dashboard").catch(() => null),
      ]);
      setInsights(insightsRes.data || null);
      setOverview(dashboardRes?.data || null);
    } catch (requestError) {
      setError(requestError.message || "Unable to load analytics.");
    } finally {
      setLoading(false);
    }
  }, [period, customStart, customEnd]);

  useEffect(() => {
    const timeout = window.setTimeout(loadAnalytics, 0);
    return () => window.clearTimeout(timeout);
  }, [loadAnalytics]);

  const isWorkspace = insights?.scope === "workspace";
  const kpis = insights?.kpis || {};
  const comparison = insights?.comparison || {};
  const seo = useMemo(() => insights?.seo || {}, [insights?.seo]);
  const workspace = insights?.workspace || null;
  const summary = overview?.summary || {};
  const recentPosts = overview?.recent?.posts || [];
  const recentLeads = overview?.recent?.leads || [];
  const recentMedia = overview?.recent?.media || [];

  const periodLabel =
    PERIODS.find((item) => item.value === period)?.label || "Last 30 days";
  const rangeLabel = insights?.range
    ? `${formatDate(insights.range.start)} – ${formatDate(insights.range.end)}`
    : "";

  const pendingComments = useMemo(() => {
    const rows = overview?.breakdowns?.commentStatuses || [];
    const entry = rows.find((item) => String(item.name).toLowerCase() === "pending");
    return Number(entry?.value || 0);
  }, [overview?.breakdowns?.commentStatuses]);

  const attentionItems = useMemo(() => {
    if (!insights) return [];
    const items = [];
    const missingMeta = Math.max(0, (seo.total || 0) - (seo.metaDescription || 0));

    if (isWorkspace && Number(summary.newLeads || 0) > 0) {
      items.push({
        id: "new-leads",
        label: "New leads awaiting follow-up",
        count: summary.newLeads,
        href: "/leads",
        tone: "info",
        stripe: "border-l-[#0F5E63]",
      });
    }
    if (isWorkspace && Number(summary.unreadMessages || 0) > 0) {
      items.push({
        id: "unread-messages",
        label: "Unread inbox messages",
        count: summary.unreadMessages,
        href: "/messages",
        tone: "warning",
        stripe: "border-l-[#D97706]",
      });
    }
    if (isWorkspace && pendingComments > 0) {
      items.push({
        id: "pending-comments",
        label: "Comments awaiting moderation",
        count: pendingComments,
        href: "/comments",
        tone: "warning",
        stripe: "border-l-[#D97706]",
      });
    }
    if (Number(summary.draftPosts || 0) > 0) {
      items.push({
        id: "draft-posts",
        label: "Draft posts unpublished",
        count: summary.draftPosts,
        href: "/blog",
        tone: "neutral",
        stripe: "border-l-[#64748B]",
      });
    }
    if (missingMeta > 0) {
      items.push({
        id: "missing-meta",
        label: "Posts missing meta descriptions",
        count: missingMeta,
        href: "/blog",
        tone: "warning",
        stripe: "border-l-[#D97706]",
      });
    }
    if (Number(seo.noIndex || 0) > 0) {
      items.push({
        id: "noindex-posts",
        label: "Posts marked noindex",
        count: seo.noIndex,
        href: "/blog",
        tone: "danger",
        stripe: "border-l-[#B91C1C]",
      });
    }

    return items;
  }, [
    insights,
    isWorkspace,
    pendingComments,
    seo.metaDescription,
    seo.noIndex,
    seo.total,
    summary.draftPosts,
    summary.newLeads,
    summary.unreadMessages,
  ]);
  const timelineRows = useMemo(() => insights?.timeline || [], [insights?.timeline]);

  const hasTimelineData = useMemo(
    () =>
      timelineRows.some(
        (row) =>
          row.posts ||
          row.services ||
          row.projects ||
          row.media ||
          row.activity ||
          row.leads,
      ),
    [timelineRows],
  );

  const chartSeries = useMemo(() => {
    const definitions =
      timelineMode === "content"
        ? [
            { key: "posts", label: "Posts", color: "#0F5E63" },
            { key: "services", label: "Services", color: "#1D8A91" },
            { key: "projects", label: "Projects", color: "#D97706" },
          ]
        : [
            { key: "activity", label: "Audit events", color: "#0F5E63" },
            { key: "media", label: "Uploads", color: "#1D8A91" },
            ...(isWorkspace ? [{ key: "leads", label: "Leads", color: "#D97706" }] : []),
          ];

    return definitions.map((series) => ({
      ...series,
      total: timelineRows.reduce((sum, row) => sum + Number(row?.[series.key] || 0), 0),
    }));
  }, [isWorkspace, timelineMode, timelineRows]);

  const seoBars = useMemo(() => {
    const total = Number(seo.total || 0);
    if (!total) return [];
    const pct = (count) => Math.round((Number(count || 0) / total) * 100);
    return [
      { label: "Indexed & published", count: seo.indexed || 0, total, pct: pct(seo.indexed), color: "#0F5E63" },
      { label: "Meta title", count: seo.metaTitle || 0, total, pct: pct(seo.metaTitle), color: "#1D8A91" },
      { label: "Meta description", count: seo.metaDescription || 0, total, pct: pct(seo.metaDescription), color: "#15803D" },
      { label: "OG social image", count: seo.ogImage || 0, total, pct: pct(seo.ogImage), color: "#D97706" },
    ];
  }, [seo]);

  const pipelineChart = useMemo(() => {
    const rows = (workspace?.pipeline || []).map((stage, idx) => ({
      name: stage.name,
      value: Number(stage.value || 0),
      color: PIPELINE_COLORS[stage.name] || FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
    }));
    const total = rows.reduce((sum, item) => sum + item.value, 0);
    return {
      rows,
      nonZero: rows.filter((item) => item.value > 0),
      total,
    };
  }, [workspace?.pipeline]);

  const postStatusChart = useMemo(() => {
    const rows = (overview?.breakdowns?.postStatuses || []).map((item, idx) => ({
      name: item.name,
      value: Number(item.value || 0),
      color: FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
    }));
    const total = rows.reduce((sum, item) => sum + item.value, 0);
    return {
      rows,
      nonZero: rows.filter((item) => item.value > 0),
      total,
    };
  }, [overview?.breakdowns?.postStatuses]);

  const publishedSharePct = useMemo(() => {
    const total = Number(summary.postsTotal || seo.total || 0);
    const pub = Number(summary.publishedPosts ?? kpis.published ?? 0);
    if (!total) return 0;
    return Math.round((pub / total) * 100);
  }, [kpis.published, seo.total, summary.postsTotal, summary.publishedPosts]);

  const quickShortcuts = useMemo(() => {
    const items = [
      { label: "Write Post", href: "/blog/new", icon: PenLine, desc: "Create blog or news" },
      { label: "Media Library", href: "/media", icon: Images, desc: "Upload & manage files" },
      { label: "Content Planner", href: "/planner", icon: CalendarRange, desc: "Editorial schedule" },
    ];
    if (isWorkspace) {
      items.splice(1, 0, {
        label: "SEO & Analytics",
        href: "/settings/seo",
        icon: SearchCheck,
        desc: "Robots, sitemap & GA",
      });
    } else {
      items.splice(1, 0, {
        label: "All Posts",
        href: "/blog",
        icon: FileText,
        desc: "Browse all articles",
      });
    }
    return items;
  }, [isWorkspace]);

  const topPostMaxViews = useMemo(() => {
    const list = insights?.topPosts || [];
    return Math.max(1, ...list.map((p) => Number(p.views || 0)));
  }, [insights?.topPosts]);

  const maxServiceInquiries = useMemo(() => {
    const list = insights?.servicePerformance || [];
    return Math.max(1, ...list.map((s) => Number(s.inquiries || 0)));
  }, [insights?.servicePerformance]);

  return (
    <Frame>
      <PageHeader
        title="Dashboard"
        description={
          rangeLabel
            ? `${isWorkspace ? "Workspace overview" : "Personal overview"} · ${rangeLabel}`
            : isWorkspace
              ? "Workspace overview"
              : "Personal overview"
        }
        actions={
          <>
            <div ref={periodMenuRef} className="relative">
              <button
                type="button"
                aria-expanded={periodMenuOpen}
                aria-haspopup="menu"
                onClick={() => setPeriodMenuOpen((open) => !open)}
                className="inline-flex h-9 items-center gap-2 rounded-[6px] border border-[#E4E7E5] bg-white px-3 text-[13px] font-medium text-[#17211F] transition-colors hover:border-[#CFD5D2] hover:bg-[#F7F8F7]"
              >
                <CalendarDays size={14} className="text-[#5C6865]" />
                <span>{periodLabel}</span>
                <ChevronDown
                  size={14}
                  className={`text-[#5C6865] transition-transform ${
                    periodMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {periodMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-[calc(100%+6px)] z-40 w-48 rounded-[8px] border border-[#E4E7E5] bg-white p-1 shadow-lg"
                >
                  {PERIODS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setPeriod(option.value);
                        setPeriodMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-left text-[13px] transition-colors ${
                        period === option.value
                          ? "bg-[#EBF4F4] font-medium text-[#0F5E63]"
                          : "text-[#17211F] hover:bg-[#F2F4F3]"
                      }`}
                    >
                      <span>{option.label}</span>
                      {period === option.value && <Check size={14} />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {period === "custom" && (
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  aria-label="Start date"
                  type="date"
                  value={customStart}
                  max={customEnd}
                  onChange={(event) => setCustomStart(event.target.value)}
                  className="h-9 rounded-[6px] border border-[#E4E7E5] bg-white px-2.5 text-[13px] text-[#17211F] focus:border-[#0F5E63] focus:outline-none"
                />
                <span className="text-[12px] text-[#5C6865]">to</span>
                <input
                  aria-label="End date"
                  type="date"
                  value={customEnd}
                  min={customStart}
                  max={localDateInput()}
                  onChange={(event) => setCustomEnd(event.target.value)}
                  className="h-9 rounded-[6px] border border-[#E4E7E5] bg-white px-2.5 text-[13px] text-[#17211F] focus:border-[#0F5E63] focus:outline-none"
                />
              </div>
            )}

            <Button
              variant="secondary"
              onClick={loadAnalytics}
              disabled={loading}
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              <span>Refresh</span>
            </Button>
          </>
        }
      />

      <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-5 sm:px-6">
        {loading && !insights ? (
          <div className="space-y-5">
            <MetricStripSkeleton count={4} />
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <div className="rounded-[8px] border border-[#E4E7E5] bg-white p-5 xl:col-span-8">
                <SkeletonBlock className="h-5 w-48" />
                <SkeletonBlock className="mt-4 h-72 w-full" />
              </div>
              <div className="rounded-[8px] border border-[#E4E7E5] bg-white p-5 xl:col-span-4">
                <SkeletonBlock className="h-5 w-36" />
                <div className="mt-4 space-y-3">
                  <SkeletonBlock className="h-10 w-full" />
                  <SkeletonBlock className="h-10 w-full" />
                  <SkeletonBlock className="h-10 w-full" />
                </div>
              </div>
            </div>
          </div>
        ) : error ? (
          <ErrorState
            title="Unable to load dashboard analytics"
            message={error}
            onRetry={loadAnalytics}
            retrying={loading}
          />
        ) : (
          <>
            {/* Row 1: 4 Separated Visual KPI Cards */}
            <section
              aria-label="Key metrics"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
            >
              <MetricKpiCard
                title="Posts created"
                scopeTag={periodLabel}
                value={kpis.posts}
                currentRaw={kpis.posts}
                previous={comparison.posts}
                sublabel={
                  summary.postsTotal !== undefined
                    ? `${formatNumber(summary.publishedPosts ?? kpis.published)} live · ${formatNumber(summary.postsTotal)} total`
                    : `${formatNumber(kpis.published)} live · ${formatNumber(kpis.draft)} drafts`
                }
                icon={FileText}
                accentBg="bg-[#EBF4F4] text-[#0F5E63]"
                ringPercent={publishedSharePct}
                ringColor="#0F5E63"
                href="/blog"
                linkLabel="Manage posts"
              />

              {isWorkspace ? (
                <MetricKpiCard
                  title="Leads received"
                  scopeTag={periodLabel}
                  value={kpis.leads}
                  currentRaw={kpis.leads}
                  previous={comparison.leads}
                  sublabel={`${formatNumber(workspace?.openLeads ?? 0)} open · ${formatNumber(summary.wonLeads ?? 0)} won`}
                  icon={Inbox}
                  accentBg="bg-[#EFF6FF] text-[#1D4ED8]"
                  ringPercent={Number(summary.conversionRate || 0)}
                  ringColor="#15803D"
                  ringLabel={`${Math.round(Number(summary.conversionRate || 0))}%`}
                  href="/leads"
                  linkLabel="Open pipeline"
                />
              ) : (
                <MetricKpiCard
                  title="Article views"
                  scopeTag="All accessible posts"
                  value={summary.totalPostViews ?? 0}
                  sublabel={`${formatNumber(summary.averageViewsPerPublishedPost ?? 0)} avg views per post`}
                  icon={Eye}
                  accentBg="bg-[#EFF6FF] text-[#1D4ED8]"
                  ringPercent={publishedSharePct}
                  ringColor="#1D8A91"
                  href="/blog"
                  linkLabel="View articles"
                />
              )}

              <MetricKpiCard
                title="SEO & indexing score"
                scopeTag={`${formatNumber(seo.total)} posts checked`}
                value={`${seo.score || kpis.seoScore || 0}%`}
                sublabel={`${formatNumber(seo.indexed)} indexed · ${formatNumber(seo.noIndex)} noindex`}
                icon={SearchCheck}
                accentBg="bg-[#ECFDF3] text-[#15803D]"
                ringPercent={Number(seo.score || kpis.seoScore || 0)}
                ringColor="#15803D"
                href={isWorkspace ? "/settings/seo" : "/blog"}
                linkLabel={isWorkspace ? "SEO & crawlers" : "Fix metadata"}
              />

              {isWorkspace ? (
                <MetricKpiCard
                  title="Won revenue"
                  scopeTag="All time · CMS & leads"
                  value={formatCurrency(workspace?.wonValue || 0)}
                  sublabel={`${formatNumber(summary.totalPostViews ?? 0)} views · ${formatNumber(summary.activeSubscribers ?? 0)} subscribers`}
                  icon={Wallet}
                  accentBg="bg-[#FFF7ED] text-[#C9502F]"
                  ringPercent={Math.min(
                    100,
                    workspace?.totalPosts
                      ? Math.round(((seo.indexed || 0) / workspace.totalPosts) * 100)
                      : 0,
                  )}
                  ringColor="#D97706"
                  ringLabel={`${formatNumber(kpis.activeServices)} srv`}
                  href="/messages"
                  linkLabel="View inbox"
                />
              ) : (
                <MetricKpiCard
                  title="Media & catalog"
                  scopeTag={periodLabel}
                  value={kpis.media}
                  sublabel={`${formatNumber(kpis.activeServices)} services · ${formatNumber(kpis.activeProjects)} projects`}
                  icon={Images}
                  accentBg="bg-[#FFF7ED] text-[#C9502F]"
                  href="/media"
                  linkLabel="Open media"
                />
              )}
            </section>
            {/* Row 2: Main Bar/Area Analytics + Action Queue & Quick Shortcuts */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <Panel
                title="Publishing & activity trend"
                description={`Daily volume for ${periodLabel.toLowerCase()}.`}
                className="min-w-0 xl:col-span-8"
                bodyClassName="p-4 sm:p-5"
                action={
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-0.5 text-[12px]">
                      <button
                        type="button"
                        onClick={() => setTimelineMode("content")}
                        className={`rounded-[4px] px-2.5 py-1 font-medium transition-colors ${
                          timelineMode === "content"
                            ? "bg-white text-[#17211F] shadow-2xs"
                            : "text-[#5C6865] hover:text-[#17211F]"
                        }`}
                      >
                        Content
                      </button>
                      <button
                        type="button"
                        onClick={() => setTimelineMode("activity")}
                        className={`rounded-[4px] px-2.5 py-1 font-medium transition-colors ${
                          timelineMode === "activity"
                            ? "bg-white text-[#17211F] shadow-2xs"
                            : "text-[#5C6865] hover:text-[#17211F]"
                        }`}
                      >
                        Operations
                      </button>
                    </div>

                    <div className="inline-flex rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-0.5">
                      <button
                        type="button"
                        aria-label="Bar chart view"
                        title="Bar chart"
                        onClick={() => setChartType("bar")}
                        className={`inline-flex h-6 w-7 items-center justify-center rounded-[4px] transition-colors ${
                          chartType === "bar"
                            ? "bg-white text-[#0F5E63] shadow-2xs"
                            : "text-[#5C6865] hover:text-[#17211F]"
                        }`}
                      >
                        <BarChart3 size={13} />
                      </button>
                      <button
                        type="button"
                        aria-label="Trend area view"
                        title="Area chart"
                        onClick={() => setChartType("area")}
                        className={`inline-flex h-6 w-7 items-center justify-center rounded-[4px] transition-colors ${
                          chartType === "area"
                            ? "bg-white text-[#0F5E63] shadow-2xs"
                            : "text-[#5C6865] hover:text-[#17211F]"
                        }`}
                      >
                        <TrendingUp size={13} />
                      </button>
                    </div>
                  </div>
                }
              >
                {hasTimelineData ? (
                  <>
                    <div className="mb-4 flex flex-wrap items-center gap-2.5">
                      {chartSeries.map((series) => (
                        <div
                          key={series.key}
                          className="inline-flex items-center gap-2 rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] px-2.5 py-1 text-[12px]"
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: series.color }}
                          />
                          <span className="text-[#5C6865]">{series.label}</span>
                          <span className="tabular-nums font-semibold text-[#17211F]">
                            {formatNumber(series.total)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        {chartType === "bar" ? (
                          <BarChart
                            data={timelineRows}
                            margin={{ top: 6, right: 8, left: -24, bottom: 0 }}
                            barGap={3}
                          >
                            <CartesianGrid vertical={false} stroke="#ECEFED" />
                            <XAxis
                              dataKey="label"
                              tickLine={false}
                              axisLine={false}
                              tick={{ fontSize: 11, fill: "#5C6865" }}
                              minTickGap={22}
                            />
                            <YAxis
                              allowDecimals={false}
                              tickLine={false}
                              axisLine={false}
                              tick={{ fontSize: 11, fill: "#5C6865" }}
                            />
                            <Tooltip
                              content={<ChartTooltip />}
                              cursor={{ fill: "#F2F4F3", opacity: 0.6 }}
                            />
                            {chartSeries.map((series) => (
                              <Bar
                                key={series.key}
                                dataKey={series.key}
                                name={series.label}
                                fill={series.color}
                                radius={[4, 4, 0, 0]}
                                maxBarSize={18}
                              />
                            ))}
                          </BarChart>
                        ) : (
                          <AreaChart
                            data={timelineRows}
                            margin={{ top: 6, right: 8, left: -24, bottom: 0 }}
                          >
                            <defs>
                              <linearGradient id="kravionaPrimaryFill" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#0F5E63" stopOpacity={0.18} />
                                <stop offset="100%" stopColor="#0F5E63" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid vertical={false} stroke="#ECEFED" />
                            <XAxis
                              dataKey="label"
                              tickLine={false}
                              axisLine={false}
                              tick={{ fontSize: 11, fill: "#5C6865" }}
                              minTickGap={22}
                            />
                            <YAxis
                              allowDecimals={false}
                              tickLine={false}
                              axisLine={false}
                              tick={{ fontSize: 11, fill: "#5C6865" }}
                            />
                            <Tooltip content={<ChartTooltip />} />
                            {chartSeries.map((series, index) => (
                              <Area
                                key={series.key}
                                type="monotone"
                                dataKey={series.key}
                                name={series.label}
                                stroke={series.color}
                                strokeWidth={index === 0 ? 2.25 : 1.75}
                                fill={index === 0 ? "url(#kravionaPrimaryFill)" : "transparent"}
                              />
                            ))}
                          </AreaChart>
                        )}
                      </ResponsiveContainer>
                    </div>
                  </>
                ) : (
                  <EmptyState
                    compact
                    title="No activity in this period"
                    description="Create posts, upload media, or adjust the date range to see daily trends."
                  />
                )}
              </Panel>

              <div className="min-w-0 space-y-5 xl:col-span-4">
                <Panel
                  title="Needs attention"
                  description="Items requiring editorial or workspace action."
                  action={
                    <span className="tabular-nums rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] px-2 py-0.5 text-[11px] font-semibold text-[#17211F]">
                      {attentionItems.length}
                    </span>
                  }
                >
                  {attentionItems.length > 0 ? (
                    <div className="space-y-2 p-3">
                      {attentionItems.map((item) => (
                        <Link
                          key={item.id}
                          href={item.href}
                          className={`flex items-center justify-between gap-3 rounded-[6px] border border-[#E4E7E5] border-l-[3px] ${item.stripe} bg-[#F7F8F7]/70 px-3 py-2 text-[13px] transition-colors hover:bg-[#F2F4F3]`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <AlertCircle size={14} className="shrink-0 text-[#5C6865]" />
                            <span className="truncate font-medium text-[#17211F]">
                              {item.label}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <StatusBadge
                              variant={item.tone}
                              label={formatNumber(item.count)}
                              className="tabular-nums"
                            />
                            <ChevronRight size={14} className="text-[#76827F]" />
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-start gap-2.5 px-4 py-4 text-[13px] text-[#5C6865]">
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#156E3F]" />
                      <span>All moderation, inbox, and metadata checks are clear.</span>
                    </div>
                  )}
                </Panel>

                <Panel
                  title="Quick workspace"
                  description="Jump directly to frequent tools."
                  bodyClassName="p-3"
                >
                  <div className="grid grid-cols-2 gap-2.5">
                    {quickShortcuts.map(({ label, href, icon: Icon, desc }) => (
                      <Link
                        key={href}
                        href={href}
                        className="group flex flex-col justify-between rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-3 transition-colors hover:border-[#0F5E63] hover:bg-white"
                      >
                        <span className="flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#E4E7E5] bg-white text-[#0F5E63] transition-colors group-hover:bg-[#EBF4F4]">
                          <Icon size={14} />
                        </span>
                        <div className="mt-2.5">
                          <p className="text-[12px] font-semibold text-[#17211F] group-hover:text-[#0F5E63]">
                            {label}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-[#5C6865]">
                            {desc}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </Panel>
              </div>
            </div>

            {/* Row 3: SEO Radial Ring + Pipeline Donut + Top Content / Service Demand */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              <Panel
                title="SEO metadata & indexability"
                description="Article readiness across your library."
                bodyClassName="p-4 sm:p-5"
                action={
                  isWorkspace ? (
                    <Link
                      href="/settings/seo"
                      className="text-[12px] font-medium text-[#0F5E63] hover:underline"
                    >
                      SEO control
                    </Link>
                  ) : null
                }
              >
                {seoBars.length > 0 ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-4 rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-3">
                      <RingGauge
                        percent={seo.score || 0}
                        size={64}
                        strokeWidth={6}
                        color="#0F5E63"
                      />
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-[#17211F]">
                          Overall metadata completeness
                        </p>
                        <p className="mt-0.5 text-[12px] text-[#5C6865]">
                          {formatNumber(seo.indexed)} indexed · {formatNumber(seo.noIndex)} noindex
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {seoBars.map((bar) => (
                        <div key={bar.label}>
                          <div className="mb-1 flex items-center justify-between text-[12px]">
                            <span className="font-medium text-[#17211F]">{bar.label}</span>
                            <span className="tabular-nums text-[#5C6865]">
                              {formatNumber(bar.count)}/{formatNumber(bar.total)} ({bar.pct}%)
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ECEFED]">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{ width: `${bar.pct}%`, backgroundColor: bar.color }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <EmptyState
                    compact
                    title="No posts yet"
                    description="Publish or save an article to measure SEO coverage."
                  />
                )}
              </Panel>
              {isWorkspace && workspace ? (
                <Panel
                  title="Lead pipeline distribution"
                  description="Active stages across non-archived leads."
                  bodyClassName="p-4 sm:p-5"
                  action={
                    <Link
                      href="/leads"
                      className="text-[12px] font-medium text-[#0F5E63] hover:underline"
                    >
                      Pipeline
                    </Link>
                  }
                >
                  {pipelineChart.total > 0 ? (
                    <div className="space-y-4">
                      <div className="relative h-44 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={pipelineChart.nonZero}
                              dataKey="value"
                              nameKey="name"
                              innerRadius={48}
                              outerRadius={72}
                              paddingAngle={2}
                            >
                              {pipelineChart.nonZero.map((entry) => (
                                <Cell key={entry.name} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip content={<ChartTooltip />} />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                          <span className="tabular-nums text-[20px] font-semibold text-[#17211F]">
                            {formatNumber(pipelineChart.total)}
                          </span>
                          <span className="text-[11px] text-[#5C6865]">Total leads</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-[#E4E7E5] pt-3 text-[12px]">
                        {pipelineChart.rows.map((stage) => (
                          <div key={stage.name} className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 truncate text-[#5C6865]">
                              <span
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{ backgroundColor: stage.color }}
                              />
                              <span className="truncate">{stage.name}</span>
                            </span>
                            <span className="tabular-nums font-semibold text-[#17211F]">
                              {formatNumber(stage.value)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <EmptyState
                      compact
                      title="No pipeline leads yet"
                      description="Lead status distribution will display once inquiries arrive."
                    />
                  )}
                </Panel>
              ) : (
                <Panel
                  title="Content breakdown"
                  description="Accessible post statuses & media inventory."
                  bodyClassName="p-4 sm:p-5"
                >
                  {postStatusChart.total > 0 ? (
                    <div className="space-y-4">
                      <div className="relative h-44 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={postStatusChart.nonZero}
                              dataKey="value"
                              nameKey="name"
                              innerRadius={48}
                              outerRadius={72}
                              paddingAngle={2}
                            >
                              {postStatusChart.nonZero.map((entry) => (
                                <Cell key={entry.name} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip content={<ChartTooltip />} />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                          <span className="tabular-nums text-[20px] font-semibold text-[#17211F]">
                            {formatNumber(postStatusChart.total)}
                          </span>
                          <span className="text-[11px] text-[#5C6865]">Articles</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-[#E4E7E5] pt-3 text-[12px]">
                        {postStatusChart.rows.map((item) => (
                          <div key={item.name} className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 capitalize text-[#5C6865]">
                              <span
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{ backgroundColor: item.color }}
                              />
                              <span>{item.name}</span>
                            </span>
                            <span className="tabular-nums font-semibold text-[#17211F]">
                              {formatNumber(item.value)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <EmptyState
                      compact
                      title="No posts recorded"
                      description="Publish articles to view content distribution."
                    />
                  )}
                </Panel>
              )}

              <Panel
                title={contentRankMode === "posts" ? "Top performing posts" : "Service demand"}
                description={
                  contentRankMode === "posts"
                    ? "Most read articles by total views."
                    : "Inquiries mapped to active services."
                }
                bodyClassName="p-4 sm:p-5"
                action={
                  isWorkspace ? (
                    <div className="inline-flex rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setContentRankMode("posts")}
                        className={`rounded-[4px] px-2 py-0.5 font-medium transition-colors ${
                          contentRankMode === "posts"
                            ? "bg-white text-[#17211F] shadow-2xs"
                            : "text-[#5C6865] hover:text-[#17211F]"
                        }`}
                      >
                        Posts
                      </button>
                      <button
                        type="button"
                        onClick={() => setContentRankMode("services")}
                        className={`rounded-[4px] px-2 py-0.5 font-medium transition-colors ${
                          contentRankMode === "services"
                            ? "bg-white text-[#17211F] shadow-2xs"
                            : "text-[#5C6865] hover:text-[#17211F]"
                        }`}
                      >
                        Services
                      </button>
                    </div>
                  ) : null
                }
              >
                {contentRankMode === "posts" ? (
                  insights?.topPosts?.length > 0 ? (
                    <div className="space-y-3">
                      {insights.topPosts.slice(0, 5).map((post, idx) => {
                        const widthPct = Math.max(
                          6,
                          Math.round((Number(post.views || 0) / topPostMaxViews) * 100),
                        );
                        return (
                          <div key={post.slug || idx} className="space-y-1">
                            <div className="flex items-center justify-between gap-2 text-[12px]">
                              <span className="truncate font-medium text-[#17211F]">
                                {idx + 1}. {post.title}
                              </span>
                              <span className="tabular-nums shrink-0 font-semibold text-[#0F5E63]">
                                {formatNumber(post.views)}
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ECEFED]">
                              <div
                                className="h-full rounded-full bg-[#0F5E63]"
                                style={{ width: `${widthPct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <EmptyState
                      compact
                      title="No views yet"
                      description="Published post readership will appear here."
                    />
                  )
                ) : insights?.servicePerformance?.length > 0 ? (
                  <div className="space-y-3">
                    {insights.servicePerformance.slice(0, 6).map((service) => {
                      const widthPct = service.inquiries
                        ? Math.max(8, Math.round((service.inquiries / maxServiceInquiries) * 100))
                        : 4;
                      return (
                        <div key={service.name} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-[12px]">
                            <span className="truncate font-medium text-[#17211F]">
                              {service.name}
                            </span>
                            <span className="tabular-nums shrink-0 font-semibold text-[#17211F]">
                              {formatNumber(service.inquiries)}
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ECEFED]">
                            <div
                              className="h-full rounded-full bg-[#1D8A91]"
                              style={{ width: `${widthPct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <EmptyState
                    compact
                    title="No service metrics yet"
                    description="Add active services and receive leads to compare demand."
                  />
                )}
              </Panel>
            </div>

            {/* Row 4: Recent Posts + Recent Leads/Media + Timeline Activity Feed */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <Panel
                title="Recent posts"
                description="Latest updated articles."
                className="min-w-0 xl:col-span-4"
                action={
                  <Link
                    href="/blog"
                    className="text-[12px] font-medium text-[#0F5E63] hover:underline"
                  >
                    View all
                  </Link>
                }
              >
                {recentPosts.length > 0 ? (
                  <div className="divide-y divide-[#E4E7E5]">
                    {recentPosts.slice(0, 5).map((post) => (
                      <Link
                        key={post._id || post.slug}
                        href={`/blog/edit/${post._id}`}
                        className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[#F7F8F7]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-medium text-[#17211F]">
                            {post.title || "Untitled"}
                          </p>
                          <p className="tabular-nums mt-0.5 text-[11px] text-[#5C6865]">
                            {formatNumber(post.views)} views · {formatDate(post.updatedAt || post.createdAt)}
                          </p>
                        </div>
                        <StatusBadge status={post.status} dot />
                      </Link>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    compact
                    title="No posts yet"
                    description="Create your first post to see it listed here."
                  />
                )}
              </Panel>

              {isWorkspace ? (
                <Panel
                  title="Recent leads"
                  description="Latest website & service inquiries."
                  className="min-w-0 xl:col-span-4"
                  action={
                    <Link
                      href="/leads"
                      className="text-[12px] font-medium text-[#0F5E63] hover:underline"
                    >
                      View all
                    </Link>
                  }
                >
                  {recentLeads.length > 0 ? (
                    <div className="divide-y divide-[#E4E7E5]">
                      {recentLeads.slice(0, 5).map((lead) => (
                        <div
                          key={lead._id}
                          className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#F7F8F7]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-medium text-[#17211F]">
                              {lead.name || lead.email}
                            </p>
                            <p className="truncate text-[11px] text-[#5C6865]">
                              {lead.service || lead.company || lead.source || "Website"} ·{" "}
                              {formatDate(lead.createdAt)}
                            </p>
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-1">
                            <StatusBadge status={lead.status} />
                            {lead.dealValue ? (
                              <span className="tabular-nums text-[11px] font-medium text-[#17211F]">
                                {formatCurrency(lead.dealValue, lead.currency || "INR")}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      compact
                      title="No leads yet"
                      description="Incoming sales inquiries will appear here."
                    />
                  )}
                </Panel>
              ) : (
                <Panel
                  title="Recent media uploads"
                  description="Latest uploaded images & assets."
                  className="min-w-0 xl:col-span-4"
                  action={
                    <Link
                      href="/media"
                      className="text-[12px] font-medium text-[#0F5E63] hover:underline"
                    >
                      Library
                    </Link>
                  }
                >
                  {recentMedia.length > 0 ? (
                    <div className="divide-y divide-[#E4E7E5]">
                      {recentMedia.slice(0, 5).map((asset) => (
                        <div
                          key={asset._id}
                          className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#F7F8F7]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-medium text-[#17211F]">
                              {asset.originalName || asset.fileName}
                            </p>
                            <p className="tabular-nums text-[11px] text-[#5C6865]">
                              {asset.mediaType || "file"} · {formatDate(asset.createdAt)}
                            </p>
                          </div>
                          <StatusBadge status={asset.mediaType || "file"} />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      compact
                      title="No media uploaded"
                      description="Upload images or assets to see them here."
                    />
                  )}
                </Panel>
              )}

              <Panel
                title="Latest activity"
                description="Audit events and sign-ins in period."
                className="min-w-0 xl:col-span-4"
                action={
                  insights?.system ? (
                    <span className="inline-flex items-center gap-1 rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] px-2 py-0.5 text-[11px] font-medium text-[#156E3F]">
                      <Database size={11} />
                      <span>{insights.system.database}</span>
                    </span>
                  ) : null
                }
              >
                {insights?.activity?.length > 0 ? (
                  <div className="max-h-80 overflow-y-auto px-4 py-3">
                    <ol className="relative space-y-4 border-l border-[#E4E7E5] pl-4">
                      {insights.activity.slice(0, 8).map((item) => (
                        <li key={item.id} className="relative">
                          <span
                            aria-hidden="true"
                            className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#0F5E63]"
                          />
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[12.5px] leading-snug text-[#17211F]">
                                <span className="font-semibold">{item.user}</span>{" "}
                                <span className="text-[#5C6865]">{item.action}</span>{" "}
                                <span className="font-medium">
                                  {item.resourceName || item.module}
                                </span>
                              </p>
                              <p className="tabular-nums mt-0.5 text-[11px] text-[#76827F]">
                                {item.module} · {relativeTime(item.createdAt)}
                              </p>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                ) : (
                  <EmptyState
                    compact
                    title="No activity in this period"
                    description="Logins and content edits will appear here."
                  />
                )}
              </Panel>
            </div>
          </>
        )}
      </div>
    </Frame>
  );
}