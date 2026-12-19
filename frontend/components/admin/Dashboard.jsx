"use client";
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Briefcase,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Database,
  Eye,
  FileText,
  Images,
  Inbox,
  Mail,
  PenLine,
  RefreshCw,
  SearchCheck,
  TrendingUp,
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
import Frame from "@/components/admin/Frame/Frame";
import { apiRequest, formatCurrency, formatDate } from "@/components/admin/api";
import {
  Button,
  EmptyState,
  ErrorState,
  MetricStripSkeleton,
  PageHeader,
  SkeletonBlock,
  StatusBadge,
} from "@/components/admin/ui";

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
  Contacted: "#2563EB",
  Qualified: "#0EA5E9",
  Proposal: "#F59E0B",
  Won: "#10B981",
  Lost: "#94A3B8",
};

const SERIES_PALETTE = ["#0F5E63", "#2563EB", "#10B981", "#F59E0B", "#8B5CF6", "#64748B"];

const AVATAR_TONES = [
  "bg-[#DBEAFE] text-[#1D4ED8]",
  "bg-[#D1FAE5] text-[#047857]",
  "bg-[#FEF3C7] text-[#B45309]",
  "bg-[#EDE9FE] text-[#6D28D9]",
  "bg-[#FFE4E6] text-[#BE123C]",
];

const formatNumber = (value) =>
  new Intl.NumberFormat("en-IN").format(Number(value || 0));

const truncateLabel = (text = "", max = 14) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "?";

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

function aggregateWeekly(rows = [], keys = []) {
  if (!Array.isArray(rows) || rows.length <= 14) return rows;
  const buckets = [];
  for (let i = 0; i < rows.length; i += 7) {
    const slice = rows.slice(i, i + 7);
    const firstLabel = slice[0]?.label || "";
    const lastLabel = slice[slice.length - 1]?.label || "";
    const entry = {
      label:
        firstLabel && lastLabel && firstLabel !== lastLabel
          ? `${firstLabel.split(" ")[0]}–${lastLabel}`
          : firstLabel,
    };
    keys.forEach((key) => {
      entry[key] = slice.reduce((sum, item) => sum + Number(item?.[key] || 0), 0);
    });
    buckets.push(entry);
  }
  return buckets;
}

function RingGauge({
  percent = 0,
  size = 56,
  strokeWidth = 5.5,
  color = "#0F5E63",
  trackColor = "#EBF0F5",
  textColor = "#17211F",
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
          stroke={trackColor}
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
      <span
        className="tabular-nums absolute text-[11px] font-bold"
        style={{ color: textColor }}
      >
        {label ?? `${Math.round(clamped)}%`}
      </span>
    </div>
  );
}

function SemiArcGauge({ percent = 0, label = "SEO Score", subtitle = "" }) {
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  const width = 188;
  const height = 104;
  const stroke = 12;
  const radius = 76;
  const cx = width / 2;
  const cy = 88;
  const arcLen = Math.PI * radius;
  const offset = arcLen - (clamped / 100) * arcLen;

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width, height }}>
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
          <defs>
            <linearGradient id="seoArcGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0F5E63" />
              <stop offset="60%" stopColor="#14B8A6" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>
          </defs>
          <path
            d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
            fill="none"
            stroke="#E8EEF5"
            strokeWidth={stroke}
            strokeLinecap="round"
          />
          <path
            d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
            fill="none"
            stroke="url(#seoArcGradient)"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={arcLen}
            strokeDashoffset={offset}
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-x-0 bottom-1 flex flex-col items-center">
          <span className="tabular-nums text-[28px] font-bold leading-none tracking-tight text-[#17211F]">
            {Math.round(clamped)}%
          </span>
          <span className="mt-1 text-[11px] font-medium text-[#5C6865]">{label}</span>
        </div>
      </div>
      {subtitle && (
        <p className="mt-1 text-[12px] text-[#5C6865]">{subtitle}</p>
      )}
    </div>
  );
}

function DashboardCard({
  title,
  description,
  action,
  className = "",
  bodyClassName = "",
  children,
}) {
  return (
    <section
      className={`rounded-[16px] border border-[#E5E9F0] bg-white shadow-[0_2px_12px_rgba(15,23,42,0.035)] ${className}`}
    >
      {(title || description || action) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1F4F8] px-5 py-4">
          <div className="min-w-0">
            {title && (
              <h2 className="text-[14.5px] font-semibold tracking-[-0.01em] text-[#17211F]">
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-0.5 text-[12px] text-[#64748B]">{description}</p>
            )}
          </div>
          {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

function MetricBentoCard({
  featured = false,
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
  badgeText,
  badgeTone = "neutral",
  currentRaw,
  previous,
}) {
  const change = computeChange(currentRaw, previous);
  const displayValue = typeof value === "string" ? value : formatNumber(value);

  const badgeToneClasses = featured
    ? "bg-white/15 text-white border border-white/15"
    : {
        success: "bg-[#ECFDF5] text-[#047857]",
        warning: "bg-[#FEF3C7] text-[#B45309]",
        info: "bg-[#EFF6FF] text-[#1D4ED8]",
        neutral: "bg-[#F1F5F9] text-[#475569]",
      }[badgeTone] || "bg-[#F1F5F9] text-[#475569]";

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden rounded-[16px] p-5 transition-all ${
        featured
          ? "bg-gradient-to-br from-[#0F5E63] via-[#0C4E53] to-[#08383D] text-white shadow-[0_10px_24px_rgba(15,94,99,0.22)]"
          : "border border-[#E5E9F0] bg-white text-[#17211F] shadow-[0_2px_12px_rgba(15,23,42,0.035)] hover:border-[#CFD8E3]"
      }`}
    >
      {featured && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/8"
        />
      )}

      <div className="relative flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {Icon && (
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] ${
                featured ? "bg-white/15 text-white" : accentBg
              }`}
            >
              <Icon size={17} />
            </span>
          )}
          <div className="min-w-0">
            <p className={`truncate text-[13px] font-semibold ${featured ? "text-white" : "text-[#17211F]"}`}>
              {title}
            </p>
            {scopeTag && (
              <p className={`truncate text-[11px] ${featured ? "text-white/70" : "text-[#64748B]"}`}>
                {scopeTag}
              </p>
            )}
          </div>
        </div>

        {change !== null ? (
          <span
            className={`tabular-nums inline-flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              featured
                ? "bg-white/15 text-emerald-200"
                : change >= 0
                  ? "bg-[#ECFDF5] text-[#047857]"
                  : "bg-[#FEF2F2] text-[#B91C1C]"
            }`}
            title={`Previous period: ${formatNumber(previous)}`}
          >
            {change >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
            {change >= 0 ? "+" : ""}
            {change}%
          </span>
        ) : badgeText ? (
          <span
            className={`tabular-nums inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${badgeToneClasses}`}
          >
            {badgeText}
          </span>
        ) : null}
      </div>

      <div className="relative mt-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div
            className={`tabular-nums truncate text-[30px] font-bold leading-tight tracking-[-0.03em] ${
              featured ? "text-white" : "text-[#0F172A]"
            }`}
          >
            {displayValue}
          </div>
          {sublabel && (
            <p className={`tabular-nums mt-1 truncate text-[12px] ${featured ? "text-white/75" : "text-[#64748B]"}`}>
              {sublabel}
            </p>
          )}
        </div>

        {typeof ringPercent === "number" && (
          <RingGauge
            percent={ringPercent}
            color={featured ? "#6EE7B7" : ringColor}
            trackColor={featured ? "rgba(255,255,255,0.18)" : "#EBF0F5"}
            textColor={featured ? "#FFFFFF" : "#17211F"}
            label={ringLabel}
            size={56}
            strokeWidth={5.5}
          />
        )}
      </div>

      {href && (
        <div
          className={`relative mt-4 border-t pt-2.5 ${
            featured ? "border-white/15" : "border-[#F1F4F8]"
          }`}
        >
          <Link
            href={href}
            className={`inline-flex items-center gap-1 text-[12px] font-semibold transition-colors ${
              featured
                ? "text-white/90 hover:text-white"
                : "text-[#0F5E63] hover:text-[#0B474B]"
            }`}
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
  const fullLabel = payload?.[0]?.payload?.fullTitle || label;
  return (
    <div className="max-w-[240px] rounded-[10px] border border-[#E5E9F0] bg-white px-3 py-2 text-[12px] shadow-lg">
      {fullLabel ? (
        <p className="mb-1.5 line-clamp-2 font-semibold text-[#17211F]">
          {fullLabel}
        </p>
      ) : null}
      <div className="space-y-1">
        {payload.map((entry) => (
          <p
            key={entry.dataKey || entry.name}
            className="tabular-nums flex items-center justify-between gap-4 text-[#64748B]"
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
  const [mainChartTab, setMainChartTab] = useState("readership");
  const [timelineChartStyle, setTimelineChartStyle] = useState("area");
  const [showcaseTab, setShowcaseTab] = useState("posts");
  const [inquiryTab, setInquiryTab] = useState("auto");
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

  const loadAnalytics = useCallback(async (forceFresh = false) => {
    setLoading(true);
    setError("");
    try {
      const query =
        period === "custom"
          ? `range=custom&start=${customStart}&end=${customEnd}`
          : `range=${period}`;
      const opts = forceFresh === true ? { fresh: true } : {};
      const [insightsRes, dashboardRes] = await Promise.all([
        apiRequest(`/analytics/insights?${query}`, opts),
        apiRequest("/analytics/dashboard", opts).catch(() => null),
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
  const recentMessages = overview?.recent?.messages || [];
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
        href: "/admin/leads",
        tone: "info",
        cardClass: "border-[#BFDBFE] bg-[#EFF6FF]/75",
      });
    }
    if (isWorkspace && Number(summary.unreadMessages || 0) > 0) {
      items.push({
        id: "unread-messages",
        label: "Unread inbox messages",
        count: summary.unreadMessages,
        href: "/admin/messages",
        tone: "warning",
        cardClass: "border-[#FDE68A] bg-[#FFFBEB]/85",
      });
    }
    if (isWorkspace && pendingComments > 0) {
      items.push({
        id: "pending-comments",
        label: "Comments awaiting moderation",
        count: pendingComments,
        href: "/admin/comments",
        tone: "warning",
        cardClass: "border-[#FDE68A] bg-[#FFFBEB]/85",
      });
    }
    if (Number(summary.draftPosts || 0) > 0) {
      items.push({
        id: "draft-posts",
        label: "Draft posts unpublished",
        count: summary.draftPosts,
        href: "/admin/blog",
        tone: "neutral",
        cardClass: "border-[#E2E8F0] bg-[#F8FAFC]",
      });
    }
    if (missingMeta > 0) {
      items.push({
        id: "missing-meta",
        label: "Posts missing meta descriptions",
        count: missingMeta,
        href: "/admin/blog",
        tone: "warning",
        cardClass: "border-[#FDE68A] bg-[#FFFBEB]/85",
      });
    }
    if (Number(seo.noIndex || 0) > 0) {
      items.push({
        id: "noindex-posts",
        label: "Posts marked noindex",
        count: seo.noIndex,
        href: "/admin/blog",
        tone: "danger",
        cardClass: "border-[#FECACA] bg-[#FEF2F2]/85",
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

  const readershipChartData = useMemo(() => {
    const source = insights?.topPosts || overview?.topPosts || [];
    return source.slice(0, 7).map((post, idx) => ({
      name: truncateLabel(post.title || `Post ${idx + 1}`, 13),
      fullTitle: post.title || "Untitled",
      views: Number(post.views || 0),
      color: SERIES_PALETTE[idx % 4],
    }));
  }, [insights?.topPosts, overview?.topPosts]);

  const rawTimeline = useMemo(() => insights?.timeline || [], [insights?.timeline]);

  const chartSeries = useMemo(() => {
    const definitions =
      mainChartTab === "content"
        ? [
            { key: "posts", label: "Posts", color: "#0F5E63" },
            { key: "services", label: "Services", color: "#2563EB" },
            { key: "projects", label: "Projects", color: "#F59E0B" },
          ]
        : [
            { key: "activity", label: "Audit events", color: "#0F5E63" },
            { key: "media", label: "Uploads", color: "#2563EB" },
            ...(isWorkspace ? [{ key: "leads", label: "Leads", color: "#F59E0B" }] : []),
          ];

    return definitions.map((series) => ({
      ...series,
      total: rawTimeline.reduce((sum, row) => sum + Number(row?.[series.key] || 0), 0),
    }));
  }, [isWorkspace, mainChartTab, rawTimeline]);

  const bucketedTimeline = useMemo(
    () => aggregateWeekly(rawTimeline, chartSeries.map((s) => s.key)),
    [rawTimeline, chartSeries],
  );

  const hasTimelineData = useMemo(
    () =>
      bucketedTimeline.some((row) =>
        chartSeries.some((s) => Number(row?.[s.key] || 0) > 0),
      ),
    [bucketedTimeline, chartSeries],
  );

  const seoTiles = useMemo(() => {
    const total = Number(seo.total || 0);
    if (!total) return [];
    const pct = (count) => Math.round((Number(count || 0) / total) * 100);
    return [
      { label: "Indexed Live", count: seo.indexed || 0, total, pct: pct(seo.indexed), chip: "bg-[#EBF4F4] text-[#0F5E63]" },
      { label: "Meta Titles", count: seo.metaTitle || 0, total, pct: pct(seo.metaTitle), chip: "bg-[#EFF6FF] text-[#1D4ED8]" },
      { label: "Meta Desc.", count: seo.metaDescription || 0, total, pct: pct(seo.metaDescription), chip: "bg-[#ECFDF5] text-[#047857]" },
      { label: "OG Social", count: seo.ogImage || 0, total, pct: pct(seo.ogImage), chip: "bg-[#FEF3C7] text-[#B45309]" },
    ];
  }, [seo]);

  const pipelineChart = useMemo(() => {
    const rows = (workspace?.pipeline || []).map((stage, idx) => ({
      name: stage.name,
      value: Number(stage.value || 0),
      color: PIPELINE_COLORS[stage.name] || SERIES_PALETTE[idx % SERIES_PALETTE.length],
    }));
    const total = rows.reduce((sum, item) => sum + item.value, 0);
    return {
      rows,
      nonZero: rows.filter((item) => item.value > 0),
      total,
    };
  }, [workspace?.pipeline]);

  const workspaceMixChart = useMemo(() => {
    const mediaRows = (overview?.breakdowns?.mediaTypes || []).map((item, idx) => ({
      name: `${String(item.name || "Other").toUpperCase()} assets`,
      value: Number(item.value || 0),
      color: SERIES_PALETTE[idx % SERIES_PALETTE.length],
    }));
    if (mediaRows.length > 0) {
      const total = mediaRows.reduce((sum, item) => sum + item.value, 0);
      return {
        title: "Media & asset mix",
        description: `Total storage: ${summary.mediaStorageLabel || "0 B"} across uploaded media.`,
        centerLabel: "Total assets",
        href: "/admin/media",
        linkLabel: "Media library",
        rows: mediaRows,
        nonZero: mediaRows.filter((i) => i.value > 0),
        total,
      };
    }
    const postRows = (overview?.breakdowns?.postStatuses || []).map((item, idx) => ({
      name: item.name,
      value: Number(item.value || 0),
      color: SERIES_PALETTE[idx % SERIES_PALETTE.length],
    }));
    const total = postRows.reduce((sum, item) => sum + item.value, 0);
    return {
      title: "Content status mix",
      description: "Articles across workflow states.",
      centerLabel: "Articles",
      href: "/admin/blog",
      linkLabel: "All posts",
      rows: postRows,
      nonZero: postRows.filter((i) => i.value > 0),
      total,
    };
  }, [overview?.breakdowns?.mediaTypes, overview?.breakdowns?.postStatuses, summary.mediaStorageLabel]);

  const publishedSharePct = useMemo(() => {
    const total = Number(summary.postsTotal || seo.total || 0);
    const pub = Number(summary.publishedPosts ?? kpis.published ?? 0);
    if (!total) return 0;
    return Math.round((pub / total) * 100);
  }, [kpis.published, seo.total, summary.postsTotal, summary.publishedPosts]);

  const serviceLivePct = useMemo(() => {
    const total = Number(workspace?.totalServices || kpis.activeServices || 0);
    const active = Number(kpis.activeServices || 0);
    if (!total) return 0;
    return Math.min(100, Math.round((active / total) * 100));
  }, [kpis.activeServices, workspace?.totalServices]);

  const inboxHandledPct = useMemo(() => {
    const total = Number(summary.messagesTotal || 0);
    const unread = Number(summary.unreadMessages || 0);
    if (!total) return 100;
    return Math.max(0, Math.min(100, Math.round(((total - unread) / total) * 100)));
  }, [summary.messagesTotal, summary.unreadMessages]);

  const pastelShortcuts = useMemo(() => {
    const items = [
      {
        label: "Write Post",
        desc: "New blog or news",
        href: "/admin/blog/new",
        icon: PenLine,
        cardBg: "bg-[#ECFDF5] border-[#D1FAE5] hover:border-[#10B981]",
        iconBg: "bg-[#10B981] text-white",
      },
      {
        label: "SEO & Analytics",
        desc: "Robots, GA & GSC",
        href: "/admin/settings/seo",
        icon: SearchCheck,
        cardBg: "bg-[#EFF6FF] border-[#DBEAFE] hover:border-[#2563EB]",
        iconBg: "bg-[#2563EB] text-white",
      },
      {
        label: "Email & Inbox",
        desc: `${summary.unreadMessages || 0} unread alerts`,
        href: "/admin/messages",
        icon: Mail,
        cardBg: "bg-[#FFFBEB] border-[#FDE68A] hover:border-[#F59E0B]",
        iconBg: "bg-[#F59E0B] text-white",
      },
      {
        label: "Media Library",
        desc: `${summary.mediaTotal || 0} stored files`,
        href: "/admin/media",
        icon: Images,
        cardBg: "bg-[#F5F3FF] border-[#EDE9FE] hover:border-[#7C3AED]",
        iconBg: "bg-[#7C3AED] text-white",
      },
    ];
    if (!isWorkspace) {
      items[1] = {
        label: "All Posts",
        desc: "Manage articles",
        href: "/admin/blog",
        icon: FileText,
        cardBg: "bg-[#EFF6FF] border-[#DBEAFE] hover:border-[#2563EB]",
        iconBg: "bg-[#2563EB] text-white",
      };
      items[2] = {
        label: "Content Planner",
        desc: "Editorial schedule",
        href: "/admin/planner",
        icon: FileText,
        cardBg: "bg-[#FFFBEB] border-[#FDE68A] hover:border-[#F59E0B]",
        iconBg: "bg-[#F59E0B] text-white",
      };
    }
    return items;
  }, [isWorkspace, summary.mediaTotal, summary.unreadMessages]);

  const topPostMaxViews = useMemo(() => {
    const list = insights?.topPosts || [];
    return Math.max(1, ...list.map((p) => Number(p.views || 0)));
  }, [insights?.topPosts]);

  const maxServiceInquiries = useMemo(() => {
    const list = insights?.servicePerformance || [];
    return Math.max(1, ...list.map((s) => Number(s.inquiries || 0)));
  }, [insights?.servicePerformance]);

  const showLeadsCardFirst =
    inquiryTab === "leads" ||
    (inquiryTab === "auto" && (recentLeads.length > 0 || Number(summary.leadsTotal || 0) > 0));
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
                className="inline-flex h-9 items-center gap-2 rounded-[8px] border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium text-[#17211F] shadow-2xs transition-colors hover:border-[#CBD5E1] hover:bg-[#F8FAFC]"
              >
                <CalendarDays size={14} className="text-[#64748B]" />
                <span>{periodLabel}</span>
                <ChevronDown
                  size={14}
                  className={`text-[#64748B] transition-transform ${
                    periodMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {periodMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-[calc(100%+6px)] z-40 w-48 rounded-[10px] border border-[#E2E8F0] bg-white p-1.5 shadow-xl"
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
                          ? "bg-[#EBF4F4] font-semibold text-[#0F5E63]"
                          : "text-[#17211F] hover:bg-[#F1F5F9]"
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
                  className="h-9 rounded-[8px] border border-[#E2E8F0] bg-white px-2.5 text-[13px] text-[#17211F] focus:border-[#0F5E63] focus:outline-none"
                />
                <span className="text-[12px] text-[#64748B]">to</span>
                <input
                  aria-label="End date"
                  type="date"
                  value={customEnd}
                  min={customStart}
                  max={localDateInput()}
                  onChange={(event) => setCustomEnd(event.target.value)}
                  className="h-9 rounded-[8px] border border-[#E2E8F0] bg-white px-2.5 text-[13px] text-[#17211F] focus:border-[#0F5E63] focus:outline-none"
                />
              </div>
            )}

            <Button
              variant="secondary"
              onClick={() => loadAnalytics(true)}
              disabled={loading}
              className="rounded-[8px]"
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
              <div className="rounded-[16px] border border-[#E5E9F0] bg-white p-5 xl:col-span-8">
                <SkeletonBlock className="h-5 w-48" />
                <SkeletonBlock className="mt-4 h-72 w-full" />
              </div>
              <div className="rounded-[16px] border border-[#E5E9F0] bg-white p-5 xl:col-span-4">
                <SkeletonBlock className="h-5 w-36" />
                <div className="mt-4 space-y-3">
                  <SkeletonBlock className="h-12 w-full" />
                  <SkeletonBlock className="h-12 w-full" />
                  <SkeletonBlock className="h-24 w-full" />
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
            {/* Row 1: Featured Teal Hero KPI + 3 Crisp Visual KPI Cards */}
            <section
              aria-label="Key metrics"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
            >
              <MetricBentoCard
                featured
                title="Published Articles"
                scopeTag={`+${formatNumber(kpis.posts)} added in period`}
                value={summary.postsTotal ?? kpis.posts}
                currentRaw={kpis.posts}
                previous={comparison.posts}
                sublabel={`${formatNumber(summary.publishedPosts ?? kpis.published)} live · ${formatNumber(summary.draftPosts ?? kpis.draft)} drafts`}
                icon={FileText}
                ringPercent={publishedSharePct}
                href="/admin/blog"
                linkLabel="Manage posts"
              />

              <MetricBentoCard
                title="Article Readership"
                scopeTag="Lifetime total views"
                value={summary.totalPostViews ?? 0}
                badgeText={
                  summary.averageViewsPerPublishedPost
                    ? `${formatNumber(summary.averageViewsPerPublishedPost)} avg/post`
                    : undefined
                }
                badgeTone="info"
                sublabel={`${formatNumber(summary.totalPostEngagements ?? 0)} engagements · ${formatNumber(summary.totalPostComments ?? 0)} comments`}
                icon={Eye}
                accentBg="bg-[#EFF6FF] text-[#2563EB]"
                ringPercent={Math.min(100, Math.round(Number(summary.postEngagementRate || 0) * 10))}
                ringColor="#2563EB"
                ringLabel={`${Number(summary.postEngagementRate || 0)}%`}
                href="/admin/blog"
                linkLabel="View articles"
              />

              <MetricBentoCard
                title="Active Services"
                scopeTag="Live website catalog"
                value={kpis.activeServices || 0}
                badgeText={
                  summary.publishedCategories !== undefined
                    ? `${formatNumber(summary.publishedCategories)} categories`
                    : undefined
                }
                badgeTone="success"
                sublabel={`${formatNumber(kpis.activeProjects)} case studies · ${formatNumber(summary.mediaTotal ?? kpis.media)} media assets`}
                icon={Briefcase}
                accentBg="bg-[#ECFDF5] text-[#059669]"
                ringPercent={serviceLivePct}
                ringColor="#10B981"
                href="/admin/services"
                linkLabel="Manage services"
              />

              {isWorkspace && Number(summary.leadsTotal || 0) > 0 ? (
                <MetricBentoCard
                  title="Leads & Pipeline"
                  scopeTag={periodLabel}
                  value={summary.leadsTotal}
                  currentRaw={kpis.leads}
                  previous={comparison.leads}
                  sublabel={`${formatNumber(workspace?.openLeads ?? 0)} open · ${formatCurrency(workspace?.wonValue || 0)} won`}
                  icon={Inbox}
                  accentBg="bg-[#FEF3C7] text-[#D97706]"
                  ringPercent={Number(summary.conversionRate || 0)}
                  ringColor="#F59E0B"
                  ringLabel={`${Math.round(Number(summary.conversionRate || 0))}%`}
                  href="/admin/leads"
                  linkLabel="Open pipeline"
                />
              ) : (
                <MetricBentoCard
                  title="Inbox & Audience"
                  scopeTag="Customer messages"
                  value={summary.messagesTotal ?? 0}
                  badgeText={
                    Number(summary.unreadMessages || 0) > 0
                      ? `${formatNumber(summary.unreadMessages)} unread`
                      : "All read"
                  }
                  badgeTone={Number(summary.unreadMessages || 0) > 0 ? "warning" : "success"}
                  sublabel={`${formatNumber(summary.activeSubscribers ?? summary.subscribersTotal ?? 0)} subscribers · ${formatNumber(workspace?.activeUsers ?? 0)} team`}
                  icon={Mail}
                  accentBg="bg-[#FEF3C7] text-[#D97706]"
                  ringPercent={inboxHandledPct}
                  ringColor="#F59E0B"
                  href="/admin/messages"
                  linkLabel="Open inbox"
                />
              )}
            </section>

            {/* Row 2: Rich Chart Showcase + Priority Alerts & Pastel Quick Bento */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <DashboardCard
                title={
                  mainChartTab === "readership"
                    ? "Top articles by readership"
                    : mainChartTab === "content"
                      ? "Content publishing trend"
                      : "Workspace operations trend"
                }
                description={
                  mainChartTab === "readership"
                    ? "Views across your highest-traffic published articles."
                    : rawTimeline.length > 14
                      ? `Weekly rollup for ${periodLabel.toLowerCase()}.`
                      : `Daily breakdown for ${periodLabel.toLowerCase()}.`
                }
                className="min-w-0 xl:col-span-8"
                bodyClassName="p-5"
                action={
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-[8px] border border-[#E2E8F0] bg-[#F2F5F9] p-0.5 text-[12px]">
                      <button
                        type="button"
                        onClick={() => setMainChartTab("readership")}
                        className={`rounded-[6px] px-2.5 py-1 font-medium transition-all ${
                          mainChartTab === "readership"
                            ? "bg-white text-[#0F5E63] shadow-2xs"
                            : "text-[#64748B] hover:text-[#17211F]"
                        }`}
                      >
                        Readership
                      </button>
                      <button
                        type="button"
                        onClick={() => setMainChartTab("content")}
                        className={`rounded-[6px] px-2.5 py-1 font-medium transition-all ${
                          mainChartTab === "content"
                            ? "bg-white text-[#0F5E63] shadow-2xs"
                            : "text-[#64748B] hover:text-[#17211F]"
                        }`}
                      >
                        Publishing
                      </button>
                      <button
                        type="button"
                        onClick={() => setMainChartTab("activity")}
                        className={`rounded-[6px] px-2.5 py-1 font-medium transition-all ${
                          mainChartTab === "activity"
                            ? "bg-white text-[#0F5E63] shadow-2xs"
                            : "text-[#64748B] hover:text-[#17211F]"
                        }`}
                      >
                        Operations
                      </button>
                    </div>

                    {mainChartTab !== "readership" && (
                      <div className="inline-flex rounded-[8px] border border-[#E2E8F0] bg-[#F2F5F9] p-0.5">
                        <button
                          type="button"
                          aria-label="Trend area view"
                          title="Smooth curve chart"
                          onClick={() => setTimelineChartStyle("area")}
                          className={`inline-flex h-6 w-7 items-center justify-center rounded-[6px] transition-colors ${
                            timelineChartStyle === "area"
                              ? "bg-white text-[#0F5E63] shadow-2xs"
                              : "text-[#64748B] hover:text-[#17211F]"
                          }`}
                        >
                          <TrendingUp size={13} />
                        </button>
                        <button
                          type="button"
                          aria-label="Bar chart view"
                          title="Bar chart"
                          onClick={() => setTimelineChartStyle("bar")}
                          className={`inline-flex h-6 w-7 items-center justify-center rounded-[6px] transition-colors ${
                            timelineChartStyle === "bar"
                              ? "bg-white text-[#0F5E63] shadow-2xs"
                              : "text-[#64748B] hover:text-[#17211F]"
                          }`}
                        >
                          <BarChart3 size={13} />
                        </button>
                      </div>
                    )}
                  </div>
                }
              >
                {mainChartTab === "readership" ? (
                  readershipChartData.length > 0 ? (
                    <>
                      <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        <div className="rounded-[10px] border border-[#E5E9F0] bg-[#F8FAFC] px-3 py-2">
                          <span className="text-[11px] font-medium text-[#64748B]">Total Views</span>
                          <p className="tabular-nums mt-0.5 text-[16px] font-bold text-[#0F5E63]">
                            {formatNumber(summary.totalPostViews ?? 0)}
                          </p>
                        </div>
                        <div className="rounded-[10px] border border-[#E5E9F0] bg-[#F8FAFC] px-3 py-2">
                          <span className="text-[11px] font-medium text-[#64748B]">Top Article</span>
                          <p className="tabular-nums mt-0.5 text-[16px] font-bold text-[#2563EB]">
                            {formatNumber(readershipChartData[0]?.views ?? 0)}
                          </p>
                        </div>
                        <div className="rounded-[10px] border border-[#E5E9F0] bg-[#F8FAFC] px-3 py-2">
                          <span className="text-[11px] font-medium text-[#64748B]">Avg / Post</span>
                          <p className="tabular-nums mt-0.5 text-[16px] font-bold text-[#059669]">
                            {formatNumber(summary.averageViewsPerPublishedPost ?? 0)}
                          </p>
                        </div>
                        <div className="rounded-[10px] border border-[#E5E9F0] bg-[#F8FAFC] px-3 py-2">
                          <span className="text-[11px] font-medium text-[#64748B]">Reactions</span>
                          <p className="tabular-nums mt-0.5 text-[16px] font-bold text-[#D97706]">
                            {formatNumber(summary.totalPostReactions ?? 0)}
                          </p>
                        </div>
                      </div>

                      <div className="h-72 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={readershipChartData}
                            margin={{ top: 18, right: 12, left: -10, bottom: 4 }}
                          >
                            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#E8EEF5" />
                            <XAxis
                              dataKey="name"
                              tickLine={false}
                              axisLine={false}
                              tick={{ fontSize: 11, fill: "#64748B" }}
                              interval={0}
                            />
                            <YAxis
                              allowDecimals={false}
                              tickLine={false}
                              axisLine={false}
                              tick={{ fontSize: 11, fill: "#64748B" }}
                            />
                            <Tooltip
                              content={<ChartTooltip />}
                              cursor={{ fill: "#F1F5F9", opacity: 0.75 }}
                            />
                            <Bar
                              dataKey="views"
                              name="Views"
                              radius={[8, 8, 0, 0]}
                              maxBarSize={44}
                            >
                              {readershipChartData.map((entry) => (
                                <Cell key={entry.fullTitle} fill={entry.color} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </>
                  ) : (
                    <EmptyState
                      compact
                      title="No article views yet"
                      description="Published post readership will appear once articles receive views."
                    />
                  )
                ) : hasTimelineData ? (
                  <>
                    <div className="mb-4 flex flex-wrap items-center gap-2.5">
                      {chartSeries.map((series) => (
                        <div
                          key={series.key}
                          className="inline-flex items-center gap-2 rounded-full border border-[#E5E9F0] bg-[#F8FAFC] px-3 py-1 text-[12px]"
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: series.color }}
                          />
                          <span className="text-[#64748B]">{series.label}</span>
                          <span className="tabular-nums font-bold text-[#17211F]">
                            {formatNumber(series.total)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        {timelineChartStyle === "bar" ? (
                          <BarChart
                            data={bucketedTimeline}
                            margin={{ top: 18, right: 12, left: -16, bottom: 4 }}
                            barGap={4}
                          >
                            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#E8EEF5" />
                            <XAxis
                              dataKey="label"
                              tickLine={false}
                              axisLine={false}
                              tick={{ fontSize: 11, fill: "#64748B" }}
                              minTickGap={18}
                            />
                            <YAxis
                              allowDecimals={false}
                              tickLine={false}
                              axisLine={false}
                              tick={{ fontSize: 11, fill: "#64748B" }}
                            />
                            <Tooltip
                              content={<ChartTooltip />}
                              cursor={{ fill: "#F1F5F9", opacity: 0.7 }}
                            />
                            {chartSeries.map((series) => (
                              <Bar
                                key={series.key}
                                dataKey={series.key}
                                name={series.label}
                                fill={series.color}
                                radius={[6, 6, 0, 0]}
                                maxBarSize={26}
                              />
                            ))}
                          </BarChart>
                        ) : (
                          <AreaChart
                            data={bucketedTimeline}
                            margin={{ top: 18, right: 12, left: -16, bottom: 4 }}
                          >
                            <defs>
                              <linearGradient id="kravionaPrimaryCurve" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#0F5E63" stopOpacity={0.28} />
                                <stop offset="100%" stopColor="#0F5E63" stopOpacity={0.02} />
                              </linearGradient>
                              <linearGradient id="kravionaSecondaryCurve" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#2563EB" stopOpacity={0.22} />
                                <stop offset="100%" stopColor="#2563EB" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#E8EEF5" />
                            <XAxis
                              dataKey="label"
                              tickLine={false}
                              axisLine={false}
                              tick={{ fontSize: 11, fill: "#64748B" }}
                              minTickGap={18}
                            />
                            <YAxis
                              allowDecimals={false}
                              tickLine={false}
                              axisLine={false}
                              tick={{ fontSize: 11, fill: "#64748B" }}
                            />
                            <Tooltip content={<ChartTooltip />} />
                            {chartSeries.map((series, index) => (
                              <Area
                                key={series.key}
                                type="monotone"
                                dataKey={series.key}
                                name={series.label}
                                stroke={series.color}
                                strokeWidth={index === 0 ? 2.5 : 2}
                                fill={
                                  index === 0
                                    ? "url(#kravionaPrimaryCurve)"
                                    : index === 1
                                      ? "url(#kravionaSecondaryCurve)"
                                      : "transparent"
                                }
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
                    description="Adjust the date range or switch to Readership view to inspect traffic."
                  />
                )}
              </DashboardCard>

              <div className="min-w-0 space-y-5 xl:col-span-4">
                <DashboardCard
                  title="Priority queue"
                  description="Actionable items requiring review."
                  action={
                    <span className="tabular-nums rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-bold text-[#17211F]">
                      {attentionItems.length}
                    </span>
                  }
                >
                  {attentionItems.length > 0 ? (
                    <div className="space-y-2.5 p-4">
                      {attentionItems.map((item) => (
                        <Link
                          key={item.id}
                          href={item.href}
                          className={`flex items-center justify-between gap-3 rounded-[10px] border px-3.5 py-2.5 text-[13px] transition-transform hover:-translate-y-0.5 ${item.cardClass}`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <AlertCircle size={15} className="shrink-0 text-[#475569]" />
                            <span className="truncate font-semibold text-[#17211F]">
                              {item.label}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <StatusBadge
                              variant={item.tone}
                              label={formatNumber(item.count)}
                              className="tabular-nums"
                            />
                            <ChevronRight size={14} className="text-[#64748B]" />
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-start gap-2.5 px-5 py-4 text-[13px] text-[#475569]">
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#10B981]" />
                      <span>All moderation, inbox, and metadata queues are clean.</span>
                    </div>
                  )}
                </DashboardCard>

                <DashboardCard
                  title="Quick shortcuts"
                  description="Direct access to daily tools."
                  bodyClassName="p-4"
                >
                  <div className="grid grid-cols-2 gap-3">
                    {pastelShortcuts.map(({ label, desc, href, icon: Icon, cardBg, iconBg }) => (
                      <Link
                        key={href}
                        href={href}
                        className={`group flex flex-col justify-between rounded-[12px] border p-3.5 transition-all hover:-translate-y-0.5 hover:shadow-sm ${cardBg}`}
                      >
                        <span
                          className={`flex h-9 w-9 items-center justify-center rounded-[10px] shadow-xs ${iconBg}`}
                        >
                          <Icon size={16} />
                        </span>
                        <div className="mt-3">
                          <p className="text-[13px] font-semibold text-[#0F172A]">
                            {label}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-[#475569]">
                            {desc}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </DashboardCard>
              </div>
            </div>
            {/* Row 3: SEO Arc Gauge + Pipeline/Asset Mix Donut + Content & Media Showcase */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-12">
              <DashboardCard
                title="SEO & indexing score"
                description="Live search readiness across articles."
                className="xl:col-span-4"
                bodyClassName="p-5 space-y-4"
                action={
                  isWorkspace ? (
                    <Link
                      href="/admin/settings/seo"
                      className="text-[12px] font-semibold text-[#0F5E63] hover:underline"
                    >
                      SEO settings
                    </Link>
                  ) : null
                }
              >
                {seoTiles.length > 0 ? (
                  <>
                    <div className="flex justify-center py-1">
                      <SemiArcGauge
                        percent={seo.score || 0}
                        label="SEO Health"
                        subtitle={`${formatNumber(seo.indexed)} indexed · ${formatNumber(seo.noIndex)} noindex`}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      {seoTiles.map((tile) => (
                        <div
                          key={tile.label}
                          className="rounded-[10px] border border-[#E5E9F0] bg-[#F8FAFC] p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium text-[#64748B]">
                              {tile.label}
                            </span>
                            <span
                              className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] font-bold ${tile.chip}`}
                            >
                              {tile.pct}%
                            </span>
                          </div>
                          <p className="tabular-nums mt-1 text-[15px] font-bold text-[#0F172A]">
                            {formatNumber(tile.count)}{" "}
                            <span className="text-[11px] font-normal text-[#64748B]">
                              / {formatNumber(tile.total)}
                            </span>
                          </p>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <EmptyState
                    compact
                    title="No posts yet"
                    description="Publish or save an article to measure SEO coverage."
                  />
                )}
              </DashboardCard>

              {isWorkspace && pipelineChart.total > 0 ? (
                <DashboardCard
                  title="Lead pipeline distribution"
                  description="Active stages across non-archived leads."
                  className="xl:col-span-4"
                  bodyClassName="p-5 space-y-4"
                  action={
                    <Link
                      href="/admin/leads"
                      className="text-[12px] font-semibold text-[#0F5E63] hover:underline"
                    >
                      Pipeline
                    </Link>
                  }
                >
                  <div className="relative h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pipelineChart.nonZero}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={52}
                          outerRadius={76}
                          paddingAngle={3}
                        >
                          {pipelineChart.nonZero.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip content={<ChartTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="tabular-nums text-[22px] font-bold text-[#0F172A]">
                        {formatNumber(pipelineChart.total)}
                      </span>
                      <span className="text-[11px] text-[#64748B]">Total leads</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-[#F1F4F8] pt-3 text-[12px]">
                    {pipelineChart.rows.map((stage) => (
                      <div key={stage.name} className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 truncate text-[#64748B]">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: stage.color }}
                          />
                          <span className="truncate">{stage.name}</span>
                        </span>
                        <span className="tabular-nums font-semibold text-[#0F172A]">
                          {formatNumber(stage.value)}
                        </span>
                      </div>
                    ))}
                  </div>
                </DashboardCard>
              ) : (
                <DashboardCard
                  title={workspaceMixChart.title}
                  description={workspaceMixChart.description}
                  className="xl:col-span-4"
                  bodyClassName="p-5 space-y-4"
                  action={
                    <Link
                      href={workspaceMixChart.href}
                      className="text-[12px] font-semibold text-[#0F5E63] hover:underline"
                    >
                      {workspaceMixChart.linkLabel}
                    </Link>
                  }
                >
                  {workspaceMixChart.total > 0 ? (
                    <>
                      <div className="relative h-48 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={workspaceMixChart.nonZero}
                              dataKey="value"
                              nameKey="name"
                              innerRadius={52}
                              outerRadius={76}
                              paddingAngle={3}
                            >
                              {workspaceMixChart.nonZero.map((entry) => (
                                <Cell key={entry.name} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip content={<ChartTooltip />} />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                          <span className="tabular-nums text-[22px] font-bold text-[#0F172A]">
                            {formatNumber(workspaceMixChart.total)}
                          </span>
                          <span className="text-[11px] text-[#64748B]">
                            {workspaceMixChart.centerLabel}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-[#F1F4F8] pt-3 text-[12px]">
                        {workspaceMixChart.rows.map((item) => (
                          <div key={item.name} className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 truncate text-[#64748B]">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: item.color }}
                              />
                              <span className="truncate">{item.name}</span>
                            </span>
                            <span className="tabular-nums font-semibold text-[#0F172A]">
                              {formatNumber(item.value)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <EmptyState
                      compact
                      title="No breakdown data yet"
                      description="Upload assets or publish articles to populate this breakdown."
                    />
                  )}
                </DashboardCard>
              )}

              <DashboardCard
                title={
                  showcaseTab === "posts"
                    ? "Top performing posts"
                    : showcaseTab === "services"
                      ? "Active services"
                      : "Recent media uploads"
                }
                description={
                  showcaseTab === "posts"
                    ? "Highest readership articles."
                    : showcaseTab === "services"
                      ? "Service offerings & lead inquiries."
                      : "Latest images & uploaded assets."
                }
                className="md:col-span-2 xl:col-span-4"
                bodyClassName="p-5"
                action={
                  <div className="inline-flex rounded-[8px] border border-[#E2E8F0] bg-[#F2F5F9] p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setShowcaseTab("posts")}
                      className={`rounded-[6px] px-2 py-0.5 font-medium transition-colors ${
                        showcaseTab === "posts"
                          ? "bg-white text-[#0F5E63] shadow-2xs"
                          : "text-[#64748B] hover:text-[#17211F]"
                      }`}
                    >
                      Posts
                    </button>
                    {isWorkspace && (
                      <button
                        type="button"
                        onClick={() => setShowcaseTab("services")}
                        className={`rounded-[6px] px-2 py-0.5 font-medium transition-colors ${
                          showcaseTab === "services"
                            ? "bg-white text-[#0F5E63] shadow-2xs"
                            : "text-[#64748B] hover:text-[#17211F]"
                        }`}
                      >
                        Services
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowcaseTab("media")}
                      className={`rounded-[6px] px-2 py-0.5 font-medium transition-colors ${
                        showcaseTab === "media"
                          ? "bg-white text-[#0F5E63] shadow-2xs"
                          : "text-[#64748B] hover:text-[#17211F]"
                      }`}
                    >
                      Media
                    </button>
                  </div>
                }
              >
                {showcaseTab === "posts" ? (
                  insights?.topPosts?.length > 0 ? (
                    <div className="space-y-3.5">
                      {insights.topPosts.slice(0, 5).map((post, idx) => {
                        const widthPct = Math.max(
                          8,
                          Math.round((Number(post.views || 0) / topPostMaxViews) * 100),
                        );
                        return (
                          <div key={post.slug || idx} className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2 text-[12px]">
                              <span className="truncate font-medium text-[#17211F]">
                                <span className="mr-1.5 font-bold text-[#0F5E63]">
                                  0{idx + 1}
                                </span>
                                {post.title}
                              </span>
                              <span className="tabular-nums shrink-0 rounded-full bg-[#EBF4F4] px-2 py-0.5 text-[11px] font-bold text-[#0F5E63]">
                                {formatNumber(post.views)}
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EEF2F6]">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#0F5E63] to-[#2563EB]"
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
                ) : showcaseTab === "services" ? (
                  insights?.servicePerformance?.length > 0 ? (
                    <div className="space-y-3">
                      {insights.servicePerformance.slice(0, 6).map((service) => {
                        const widthPct = service.inquiries
                          ? Math.max(10, Math.round((service.inquiries / maxServiceInquiries) * 100))
                          : 8;
                        return (
                          <div key={service.name} className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2 text-[12px]">
                              <span className="truncate font-medium text-[#17211F]">
                                {service.name}
                              </span>
                              <span className="tabular-nums shrink-0 font-semibold text-[#2563EB]">
                                {formatNumber(service.inquiries)}
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EEF2F6]">
                              <div
                                className="h-full rounded-full bg-[#2563EB]"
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
                      description="Active services will display here."
                    />
                  )
                ) : recentMedia.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    {recentMedia.slice(0, 4).map((asset) => {
                      const isImage =
                        String(asset.mediaType || "").startsWith("image") ||
                        /\.(png|jpe?g|webp|gif|svg|avif)$/i.test(asset.fileUrl || "");
                      return (
                        <Link
                          key={asset._id}
                          href="/admin/media"
                          className="group overflow-hidden rounded-[10px] border border-[#E5E9F0] bg-[#F8FAFC] transition-all hover:border-[#0F5E63]"
                        >
                          <div className="aspect-[16/10] w-full overflow-hidden bg-[#EEF2F6]">
                            {isImage && asset.fileUrl ? (
                              <img
                                src={asset.fileUrl}
                                alt={asset.originalName || asset.fileName || "Media asset"}
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-[#64748B]">
                                <Images size={20} />
                              </div>
                            )}
                          </div>
                          <p className="truncate px-2 py-1.5 text-[11px] font-medium text-[#17211F]">
                            {asset.originalName || asset.fileName}
                          </p>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <EmptyState
                    compact
                    title="No media uploaded"
                    description="Upload images to see visual previews."
                  />
                )}
              </DashboardCard>
            </div>

            {/* Row 4: Actionable Lists & Activity Timeline */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <DashboardCard
                title="Recent published posts"
                description="Latest articles updated across the CMS."
                className="min-w-0 xl:col-span-5"
                action={
                  <Link
                    href="/admin/blog"
                    className="text-[12px] font-semibold text-[#0F5E63] hover:underline"
                  >
                    View all
                  </Link>
                }
              >
                {recentPosts.length > 0 ? (
                  <div className="divide-y divide-[#F1F4F8]">
                    {recentPosts.slice(0, 5).map((post, idx) => (
                      <Link
                        key={post._id || post.slug}
                        href={`/admin/blog/edit/${post._id}`}
                        className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#F8FAFC]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="tabular-nums flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#EBF4F4] text-[12px] font-bold text-[#0F5E63]">
                            0{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-[#17211F]">
                              {post.title || "Untitled"}
                            </p>
                            <p className="tabular-nums mt-0.5 text-[11.5px] text-[#64748B]">
                              {formatNumber(post.views)} views · {formatDate(post.updatedAt || post.createdAt)}
                            </p>
                          </div>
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
              </DashboardCard>

              {isWorkspace ? (
                <DashboardCard
                  title={showLeadsCardFirst ? "Recent leads" : "Customer inbox"}
                  description={
                    showLeadsCardFirst
                      ? "Latest website & service inquiries."
                      : "Latest contact & website messages."
                  }
                  className="min-w-0 xl:col-span-4"
                  action={
                    <div className="flex items-center gap-2">
                      <div className="inline-flex rounded-[8px] border border-[#E2E8F0] bg-[#F2F5F9] p-0.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setInquiryTab("messages")}
                          className={`rounded-[6px] px-2 py-0.5 font-medium transition-colors ${
                            !showLeadsCardFirst
                              ? "bg-white text-[#0F5E63] shadow-2xs"
                              : "text-[#64748B] hover:text-[#17211F]"
                          }`}
                        >
                          Inbox
                        </button>
                        <button
                          type="button"
                          onClick={() => setInquiryTab("leads")}
                          className={`rounded-[6px] px-2 py-0.5 font-medium transition-colors ${
                            showLeadsCardFirst
                              ? "bg-white text-[#0F5E63] shadow-2xs"
                              : "text-[#64748B] hover:text-[#17211F]"
                          }`}
                        >
                          Leads
                        </button>
                      </div>
                      <Link
                        href={showLeadsCardFirst ? "/admin/leads" : "/admin/messages"}
                        className="text-[12px] font-semibold text-[#0F5E63] hover:underline"
                      >
                        Open
                      </Link>
                    </div>
                  }
                >
                  {showLeadsCardFirst ? (
                    recentLeads.length > 0 ? (
                      <div className="divide-y divide-[#F1F4F8]">
                        {recentLeads.slice(0, 5).map((lead, idx) => (
                          <div
                            key={lead._id}
                            className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#F8FAFC]"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                                  AVATAR_TONES[idx % AVATAR_TONES.length]
                                }`}
                              >
                                {getInitials(lead.name || lead.email)}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-[13px] font-semibold text-[#17211F]">
                                  {lead.name || lead.email}
                                </p>
                                <p className="truncate text-[11.5px] text-[#64748B]">
                                  {lead.service || lead.company || lead.source || "Website"} ·{" "}
                                  {formatDate(lead.createdAt)}
                                </p>
                              </div>
                            </div>
                            <div className="flex shrink-0 flex-col items-end gap-1">
                              <StatusBadge status={lead.status} />
                              {lead.dealValue ? (
                                <span className="tabular-nums text-[11px] font-semibold text-[#0F172A]">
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
                    )
                  ) : recentMessages.length > 0 ? (
                    <div className="divide-y divide-[#F1F4F8]">
                      {recentMessages.slice(0, 5).map((msg, idx) => {
                        const senderName =
                          [msg.firstName, msg.lastName].filter(Boolean).join(" ") ||
                          msg.email;
                        return (
                          <Link
                            key={msg._id}
                            href="/admin/messages"
                            className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#F8FAFC]"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                                  AVATAR_TONES[idx % AVATAR_TONES.length]
                                }`}
                              >
                                {getInitials(senderName)}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-[13px] font-semibold text-[#17211F]">
                                  {senderName}
                                </p>
                                <p className="truncate text-[11.5px] text-[#64748B]">
                                  {msg.subject || msg.email} · {formatDate(msg.createdAt)}
                                </p>
                              </div>
                            </div>
                            <StatusBadge
                              variant={msg.status === "unread" ? "warning" : "neutral"}
                              label={msg.status || "received"}
                              dot
                            />
                          </Link>
                        );
                      })}
                    </div>
                  ) : (
                    <EmptyState
                      compact
                      title="No inbox messages"
                      description="Customer inquiries and form messages will appear here."
                    />
                  )}
                </DashboardCard>
              ) : (
                <DashboardCard
                  title="Recent media uploads"
                  description="Latest uploaded images & assets."
                  className="min-w-0 xl:col-span-4"
                  action={
                    <Link
                      href="/admin/media"
                      className="text-[12px] font-semibold text-[#0F5E63] hover:underline"
                    >
                      Library
                    </Link>
                  }
                >
                  {recentMedia.length > 0 ? (
                    <div className="divide-y divide-[#F1F4F8]">
                      {recentMedia.slice(0, 5).map((asset) => (
                        <div
                          key={asset._id}
                          className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#F8FAFC]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-[#17211F]">
                              {asset.originalName || asset.fileName}
                            </p>
                            <p className="tabular-nums text-[11.5px] text-[#64748B]">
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
                </DashboardCard>
              )}

              <DashboardCard
                title="Latest activity"
                description="Real-time audit log."
                className="min-w-0 xl:col-span-3"
                action={
                  insights?.system ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#D1FAE5] bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold text-[#047857]">
                      <Database size={11} />
                      <span>{insights.system.database}</span>
                    </span>
                  ) : null
                }
              >
                {insights?.activity?.length > 0 ? (
                  <div className="max-h-[340px] overflow-y-auto px-5 py-4">
                    <ol className="relative space-y-4 border-l-2 border-[#E8EEF5] pl-4">
                      {insights.activity.slice(0, 7).map((item, idx) => (
                        <li key={item.id} className="relative">
                          <span
                            aria-hidden="true"
                            className="absolute -left-[22px] top-1.5 h-3 w-3 rounded-full border-2 border-white shadow-2xs"
                            style={{ backgroundColor: SERIES_PALETTE[idx % 4] }}
                          />
                          <div className="min-w-0">
                            <p className="text-[12.5px] leading-snug text-[#17211F]">
                              <span className="font-semibold">{item.user}</span>{" "}
                              <span className="text-[#64748B]">{item.action}</span>{" "}
                              <span className="font-medium">
                                {item.resourceName || item.module}
                              </span>
                            </p>
                            <p className="tabular-nums mt-0.5 text-[11px] text-[#94A3B8]">
                              {item.module} · {relativeTime(item.createdAt)}
                            </p>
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
              </DashboardCard>
            </div>
          </>
        )}
      </div>
    </Frame>
  );
}