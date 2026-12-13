"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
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

function MetricCard({ label, scopeTag, value, sublabel, previous, currentRaw }) {
  const change = computeChange(currentRaw, previous);
  const displayValue = typeof value === "string" ? value : formatNumber(value);

  return (
    <div className="flex flex-col justify-between p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-medium text-[#5C6865]">{label}</span>
        {scopeTag && (
          <span className="rounded-[4px] border border-[#E4E7E5] bg-[#F7F8F7] px-1.5 py-0.5 text-[11px] font-medium text-[#5C6865]">
            {scopeTag}
          </span>
        )}
      </div>

      <div className="mt-2.5 flex items-baseline justify-between gap-2">
        <span className="tabular-nums text-[24px] font-semibold tracking-[-0.02em] text-[#17211F]">
          {displayValue}
        </span>

        {change !== null && (
          <span
            className={`tabular-nums inline-flex items-center gap-0.5 rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium ${
              change >= 0
                ? "bg-[#ECFDF3] text-[#156E3F]"
                : "bg-[#FEF2F2] text-[#B91C1C]"
            }`}
            title={`Previous period: ${formatNumber(previous)}`}
          >
            {change >= 0 ? (
              <ArrowUpRight size={12} />
            ) : (
              <ArrowDownRight size={12} />
            )}
            {change >= 0 ? "+" : ""}
            {change}%
          </span>
        )}
      </div>

      {sublabel && (
        <p className="tabular-nums mt-2 text-[12px] text-[#5C6865]">{sublabel}</p>
      )}
    </div>
  );
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-[6px] border border-[#E4E7E5] bg-white px-3 py-2 text-[12px] shadow-md">
      <p className="mb-1.5 font-semibold text-[#17211F]">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <p
            key={entry.dataKey}
            className="tabular-nums flex items-center justify-between gap-4 text-[#5C6865]"
          >
            <span className="flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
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
      });
    }
    if (isWorkspace && Number(summary.unreadMessages || 0) > 0) {
      items.push({
        id: "unread-messages",
        label: "Unread inbox messages",
        count: summary.unreadMessages,
        href: "/messages",
        tone: "warning",
      });
    }
    if (isWorkspace && pendingComments > 0) {
      items.push({
        id: "pending-comments",
        label: "Comments awaiting approval",
        count: pendingComments,
        href: "/comments",
        tone: "warning",
      });
    }
    if (Number(summary.draftPosts || 0) > 0) {
      items.push({
        id: "draft-posts",
        label: "Draft posts unpublished",
        count: summary.draftPosts,
        href: "/blog",
        tone: "neutral",
      });
    }
    if (missingMeta > 0) {
      items.push({
        id: "missing-meta",
        label: "Posts missing meta descriptions",
        count: missingMeta,
        href: "/blog",
        tone: "warning",
      });
    }
    if (Number(seo.noIndex || 0) > 0) {
      items.push({
        id: "noindex-posts",
        label: "Posts marked noindex",
        count: seo.noIndex,
        href: "/blog",
        tone: "danger",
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

  const hasTimelineData = Boolean(
    insights?.timeline?.some(
      (row) =>
        row.posts ||
        row.services ||
        row.projects ||
        row.media ||
        row.activity ||
        row.leads,
    ),
  );

  const chartLegend = useMemo(() => {
    if (timelineMode === "content") {
      return [
        { key: "posts", label: "Posts", color: "#0F5E63" },
        { key: "services", label: "Services", color: "#5C6865" },
        { key: "projects", label: "Projects", color: "#9A5209" },
      ];
    }
    const items = [
      { key: "activity", label: "Audit events", color: "#0F5E63" },
      { key: "media", label: "Uploads", color: "#5C6865" },
    ];
    if (isWorkspace) {
      items.push({ key: "leads", label: "Leads", color: "#9A5209" });
    }
    return items;
  }, [isWorkspace, timelineMode]);

  const seoBars = useMemo(() => {
    const total = Number(seo.total || 0);
    if (!total) return [];
    const pct = (count) => Math.round((Number(count || 0) / total) * 100);
    return [
      { label: "Indexed & published", count: seo.indexed || 0, total, pct: pct(seo.indexed) },
      { label: "Meta title", count: seo.metaTitle || 0, total, pct: pct(seo.metaTitle) },
      { label: "Meta description", count: seo.metaDescription || 0, total, pct: pct(seo.metaDescription) },
      { label: "OG image", count: seo.ogImage || 0, total, pct: pct(seo.ogImage) },
    ];
  }, [seo]);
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
              <div className="space-y-5 xl:col-span-8">
                <div className="rounded-[8px] border border-[#E4E7E5] bg-white p-5">
                  <SkeletonBlock className="h-5 w-44" />
                  <SkeletonBlock className="mt-4 h-64 w-full" />
                </div>
                <div className="rounded-[8px] border border-[#E4E7E5] bg-white p-5">
                  <SkeletonBlock className="h-5 w-36" />
                  <SkeletonBlock className="mt-4 h-40 w-full" />
                </div>
              </div>
              <div className="space-y-5 xl:col-span-4">
                <div className="rounded-[8px] border border-[#E4E7E5] bg-white p-5">
                  <SkeletonBlock className="h-5 w-40" />
                  <div className="mt-4 space-y-3">
                    <SkeletonBlock className="h-9 w-full" />
                    <SkeletonBlock className="h-9 w-full" />
                    <SkeletonBlock className="h-9 w-full" />
                  </div>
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
            {/* Balanced 4-Column Key Metrics Strip */}
            <section
              aria-label="Key metrics"
              className="grid grid-cols-1 overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-white sm:grid-cols-2 lg:grid-cols-4 [&>*]:border-b [&>*]:border-[#E4E7E5] lg:[&>*]:border-b-0 [&>*:last-child]:border-b-0 sm:[&>*:nth-last-child(-n+2)]:border-b-0 sm:[&>*:nth-child(odd)]:border-r lg:[&>*]:border-r lg:[&>*:last-child]:border-r-0"
            >
              <MetricCard
                label="Posts created"
                scopeTag="Period"
                value={kpis.posts}
                currentRaw={kpis.posts}
                previous={comparison.posts}
                sublabel={
                  summary.postsTotal !== undefined
                    ? `${formatNumber(kpis.published)} published · ${formatNumber(summary.postsTotal)} total`
                    : `${formatNumber(kpis.published)} published · ${formatNumber(kpis.draft)} drafts`
                }
              />

              {isWorkspace ? (
                <MetricCard
                  label="Leads received"
                  scopeTag="Period"
                  value={kpis.leads}
                  currentRaw={kpis.leads}
                  previous={comparison.leads}
                  sublabel={`${formatNumber(workspace?.openLeads ?? 0)} open · ${formatNumber(summary.wonLeads ?? 0)} won`}
                />
              ) : (
                <MetricCard
                  label="Media uploaded"
                  scopeTag="Period"
                  value={kpis.media}
                  sublabel={
                    summary.mediaTotal !== undefined
                      ? `${formatNumber(summary.mediaTotal)} total files`
                      : "Files added in period"
                  }
                />
              )}

              {isWorkspace ? (
                <MetricCard
                  label="Won deal value"
                  scopeTag="All time"
                  value={formatCurrency(workspace?.wonValue || 0)}
                  sublabel={`${formatNumber(kpis.activeServices)} services · ${formatNumber(kpis.activeProjects)} case studies`}
                />
              ) : (
                <MetricCard
                  label="Active catalog"
                  scopeTag="Total"
                  value={Number(kpis.activeServices || 0) + Number(kpis.activeProjects || 0)}
                  sublabel={`${formatNumber(kpis.activeServices)} services · ${formatNumber(kpis.activeProjects)} case studies`}
                />
              )}

              <MetricCard
                label="SEO coverage"
                scopeTag="All posts"
                value={`${kpis.seoScore || 0}%`}
                sublabel={`${formatNumber(seo.indexed)} of ${formatNumber(seo.total)} indexed`}
              />
            </section>

            {/* Primary Asymmetric Grid: 8 cols analytics & tables / 4 cols operational rail */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <div className="min-w-0 space-y-5 xl:col-span-8">
                <Panel
                  title="Publishing & activity trend"
                  description={`Daily breakdown for ${periodLabel.toLowerCase()}.`}
                  bodyClassName="p-4 sm:p-5"
                  action={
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
                  }
                >
                  {hasTimelineData ? (
                    <>
                      <div className="mb-3 flex flex-wrap items-center gap-4 text-[12px] text-[#5C6865]">
                        {chartLegend.map((series) => (
                          <span key={series.key} className="inline-flex items-center gap-1.5">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: series.color }}
                            />
                            <span className="font-medium text-[#17211F]">{series.label}</span>
                          </span>
                        ))}
                      </div>

                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart
                            data={insights.timeline}
                            margin={{ top: 6, right: 8, left: -24, bottom: 0 }}
                          >
                            <defs>
                              <linearGradient id="kravionaPrimaryFill" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#0F5E63" stopOpacity={0.14} />
                                <stop offset="100%" stopColor="#0F5E63" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid vertical={false} stroke="#E4E7E5" />
                            <XAxis
                              dataKey="label"
                              tickLine={false}
                              axisLine={false}
                              tick={{ fontSize: 11, fill: "#5C6865" }}
                              minTickGap={24}
                            />
                            <YAxis
                              allowDecimals={false}
                              tickLine={false}
                              axisLine={false}
                              tick={{ fontSize: 11, fill: "#5C6865" }}
                            />
                            <Tooltip content={<ChartTooltip />} />
                            {timelineMode === "content" ? (
                              <>
                                <Area
                                  type="monotone"
                                  dataKey="posts"
                                  name="Posts"
                                  stroke="#0F5E63"
                                  strokeWidth={2}
                                  fill="url(#kravionaPrimaryFill)"
                                />
                                <Area
                                  type="monotone"
                                  dataKey="services"
                                  name="Services"
                                  stroke="#5C6865"
                                  strokeWidth={1.75}
                                  fill="transparent"
                                />
                                <Area
                                  type="monotone"
                                  dataKey="projects"
                                  name="Projects"
                                  stroke="#9A5209"
                                  strokeWidth={1.75}
                                  fill="transparent"
                                />
                              </>
                            ) : (
                              <>
                                <Area
                                  type="monotone"
                                  dataKey="activity"
                                  name="Audit events"
                                  stroke="#0F5E63"
                                  strokeWidth={2}
                                  fill="url(#kravionaPrimaryFill)"
                                />
                                <Area
                                  type="monotone"
                                  dataKey="media"
                                  name="Uploads"
                                  stroke="#5C6865"
                                  strokeWidth={1.75}
                                  fill="transparent"
                                />
                                {isWorkspace && (
                                  <Area
                                    type="monotone"
                                    dataKey="leads"
                                    name="Leads"
                                    stroke="#9A5209"
                                    strokeWidth={1.75}
                                    fill="transparent"
                                  />
                                )}
                              </>
                            )}
                          </AreaChart>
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
                {/* Recent Posts & Recent Leads / Top Posts */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  <Panel
                    title="Recent posts"
                    description="Latest updated articles."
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
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-[13px]">
                          <thead className="border-b border-[#E4E7E5] bg-[#F7F8F7] text-[12px] font-medium text-[#5C6865]">
                            <tr>
                              <th className="px-4 py-2">Title</th>
                              <th className="px-3 py-2">Status</th>
                              <th className="px-3 py-2 text-right">Views</th>
                              <th className="px-4 py-2 text-right">Updated</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E4E7E5]">
                            {recentPosts.slice(0, 6).map((post) => (
                              <tr key={post._id || post.slug} className="hover:bg-[#F7F8F7]">
                                <td className="max-w-[200px] px-4 py-2.5">
                                  <Link
                                    href={`/blog/edit/${post._id}`}
                                    className="block truncate font-medium text-[#17211F] hover:text-[#0F5E63]"
                                  >
                                    {post.title || "Untitled"}
                                  </Link>
                                </td>
                                <td className="px-3 py-2.5">
                                  <StatusBadge status={post.status} dot />
                                </td>
                                <td className="tabular-nums px-3 py-2.5 text-right text-[#5C6865]">
                                  {formatNumber(post.views)}
                                </td>
                                <td className="tabular-nums whitespace-nowrap px-4 py-2.5 text-right text-[#5C6865]">
                                  {formatDate(post.updatedAt || post.createdAt)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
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
                      description="Latest website inquiries."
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
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-[13px]">
                            <thead className="border-b border-[#E4E7E5] bg-[#F7F8F7] text-[12px] font-medium text-[#5C6865]">
                              <tr>
                                <th className="px-4 py-2">Contact</th>
                                <th className="px-3 py-2">Status</th>
                                <th className="px-3 py-2 text-right">Value</th>
                                <th className="px-4 py-2 text-right">Received</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E4E7E5]">
                              {recentLeads.slice(0, 6).map((lead) => (
                                <tr key={lead._id} className="hover:bg-[#F7F8F7]">
                                  <td className="max-w-[180px] px-4 py-2.5">
                                    <p className="truncate font-medium text-[#17211F]">
                                      {lead.name || lead.email}
                                    </p>
                                    <p className="truncate text-[12px] text-[#5C6865]">
                                      {lead.service || lead.company || lead.source || "Website"}
                                    </p>
                                  </td>
                                  <td className="px-3 py-2.5">
                                    <StatusBadge status={lead.status} />
                                  </td>
                                  <td className="tabular-nums px-3 py-2.5 text-right text-[#17211F]">
                                    {lead.dealValue
                                      ? formatCurrency(lead.dealValue, lead.currency || "INR")
                                      : "—"}
                                  </td>
                                  <td className="tabular-nums whitespace-nowrap px-4 py-2.5 text-right text-[#5C6865]">
                                    {formatDate(lead.createdAt)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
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
                      title="Top posts by views"
                      description="Lifetime views across published posts."
                    >
                      {insights?.topPosts?.length > 0 ? (
                        <div className="divide-y divide-[#E4E7E5]">
                          {insights.topPosts.slice(0, 6).map((post, index) => (
                            <div
                              key={post.slug}
                              className="flex items-center justify-between gap-3 px-4 py-2.5"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span className="tabular-nums w-5 text-[12px] font-medium text-[#76827F]">
                                  {index + 1}.
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-[13px] font-medium text-[#17211F]">
                                    {post.title}
                                  </p>
                                  <p className="text-[12px] text-[#5C6865]">
                                    {post.status} · {post.readTime} min read
                                  </p>
                                </div>
                              </div>
                              <span className="tabular-nums shrink-0 text-[13px] font-medium text-[#17211F]">
                                {formatNumber(post.views)}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <EmptyState
                          compact
                          title="No views recorded yet"
                          description="Published posts with view data will appear here."
                        />
                      )}
                    </Panel>
                  )}
                </div>

                <Panel
                  title="Recent activity"
                  description="Audit trail and sign-in events scoped to your role."
                >
                  {insights?.activity?.length > 0 ? (
                    <div className="max-h-72 divide-y divide-[#E4E7E5] overflow-y-auto">
                      {insights.activity.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13px]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[#17211F]">
                              <span className="font-medium">{item.user}</span>{" "}
                              <span className="text-[#5C6865]">{item.action}</span>{" "}
                              <span className="font-medium">
                                {item.resourceName || item.module}
                              </span>
                            </p>
                            <p className="tabular-nums mt-0.5 text-[12px] text-[#5C6865]">
                              {item.module} · {relativeTime(item.createdAt)}
                              {item.ipAddress ? ` · ${item.ipAddress}` : ""}
                            </p>
                          </div>
                          <StatusBadge status={item.module} />
                        </div>
                      ))}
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

              {/* Right Operational Rail */}
              <div className="min-w-0 space-y-5 xl:col-span-4">
                <Panel
                  title="Needs attention"
                  description="Queues and checks requiring review."
                  action={
                    <span className="tabular-nums rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] px-2 py-0.5 text-[11px] font-medium text-[#5C6865]">
                      {attentionItems.length}
                    </span>
                  }
                >
                  {attentionItems.length > 0 ? (
                    <div className="divide-y divide-[#E4E7E5]">
                      {attentionItems.map((item) => (
                        <Link
                          key={item.id}
                          href={item.href}
                          className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13px] transition-colors hover:bg-[#F7F8F7]"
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
                      <span>All moderation, inbox, and metadata queues are caught up.</span>
                    </div>
                  )}
                </Panel>

                <Panel
                  title="SEO & indexing health"
                  description="Metadata completeness across articles."
                  bodyClassName="p-4"
                  action={
                    isWorkspace ? (
                      <Link
                        href="/settings/seo"
                        className="text-[12px] font-medium text-[#0F5E63] hover:underline"
                      >
                        SEO settings
                      </Link>
                    ) : null
                  }
                >
                  {seoBars.length > 0 ? (
                    <div className="space-y-3.5">
                      {seoBars.map((bar) => (
                        <div key={bar.label}>
                          <div className="mb-1 flex items-center justify-between text-[13px]">
                            <span className="text-[#17211F]">{bar.label}</span>
                            <span className="tabular-nums font-medium text-[#5C6865]">
                              {formatNumber(bar.count)}/{formatNumber(bar.total)} ({bar.pct}%)
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F2F4F3]">
                            <div
                              className="h-full rounded-full bg-[#0F5E63]"
                              style={{ width: `${bar.pct}%` }}
                            />
                          </div>
                        </div>
                      ))}

                      <div className="flex items-center justify-between border-t border-[#E4E7E5] pt-3 text-[12px] text-[#5C6865]">
                        <span>Posts marked noindex</span>
                        <span className="tabular-nums font-semibold text-[#17211F]">
                          {formatNumber(seo.noIndex)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <EmptyState
                      compact
                      title="No posts yet"
                      description="Publish or save a post to track SEO metadata coverage."
                    />
                  )}
                </Panel>

                {isWorkspace && workspace ? (
                  <Panel
                    title="Lead pipeline & system"
                    description="Active pipeline stages and service status."
                    bodyClassName="p-4 space-y-4"
                  >
                    <div className="space-y-2">
                      {workspace.pipeline?.map((stage) => (
                        <div
                          key={stage.name}
                          className="flex items-center justify-between text-[13px]"
                        >
                          <span className="text-[#5C6865]">{stage.name}</span>
                          <span className="tabular-nums font-medium text-[#17211F]">
                            {formatNumber(stage.value)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {insights?.system && (
                      <div className="space-y-2 border-t border-[#E4E7E5] pt-3 text-[12px]">
                        <div className="flex items-center justify-between">
                          <span className="text-[#5C6865]">Team seats active</span>
                          <span className="tabular-nums font-medium text-[#17211F]">
                            {formatNumber(workspace?.activeUsers ?? 0)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[#5C6865]">Database</span>
                          <StatusBadge status={insights.system.database} dot />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[#5C6865]">Audit events (period)</span>
                          <span className="tabular-nums font-medium text-[#17211F]">
                            {formatNumber(insights.system.auditEvents)}
                          </span>
                        </div>
                      </div>
                    )}
                  </Panel>
                ) : (
                  <Panel
                    title="Content inventory"
                    description="Your accessible totals."
                    bodyClassName="p-4 space-y-2.5 text-[13px]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[#5C6865]">Total posts</span>
                      <span className="tabular-nums font-medium text-[#17211F]">
                        {formatNumber(summary.postsTotal ?? kpis.posts)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#5C6865]">Published</span>
                      <span className="tabular-nums font-medium text-[#17211F]">
                        {formatNumber(summary.publishedPosts ?? kpis.published)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#5C6865]">Drafts</span>
                      <span className="tabular-nums font-medium text-[#17211F]">
                        {formatNumber(summary.draftPosts ?? kpis.draft)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#5C6865]">Total media files</span>
                      <span className="tabular-nums font-medium text-[#17211F]">
                        {formatNumber(summary.mediaTotal ?? kpis.media)}
                      </span>
                    </div>
                  </Panel>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </Frame>
  );
}