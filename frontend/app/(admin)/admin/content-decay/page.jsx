"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Edit3, Eye, RefreshCw, Search, TrendingDown } from "lucide-react";
import Frame from "@/components/admin/Frame/Frame";
import { apiRequest, formatDate } from "@/components/admin/api";
import {
  Button,
  DataTable,
  Input,
  PageHeader,
  Select,
  StatusBadge,
} from "@/components/admin/ui";

const DAY = 24 * 60 * 60 * 1000;

function getReactions(post) {
  const reactions = post.reactions || {};
  return (
    Number(reactions.like || 0) +
    Number(reactions.dislike || 0) +
    Number(reactions.share || 0)
  );
}

function daysSince(value) {
  if (!value) return 0;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 0;
  return Math.max(0, Math.floor((Date.now() - date.getTime()) / DAY));
}

function getCategoryLabel(category) {
  if (!category) return "Uncategorized";
  if (typeof category === "string") return category;
  return category.name || category.slug || "Uncategorized";
}

function analyzePost(post) {
  const ageDays = daysSince(post.publishedAt || post.createdAt);
  const updatedDays = daysSince(post.updatedAt || post.createdAt);
  const views = Number(post.views || 0);
  const comments = Number(post.commentCount || 0);
  const reactions = getReactions(post);
  const engagement = comments + reactions;
  let score = 0;
  const reasons = [];

  if ((post.status || "").toLowerCase() !== "published") {
    score += 8;
    reasons.push("Not published");
  }

  if (ageDays >= 240) {
    score += 32;
    reasons.push("Old content");
  } else if (ageDays >= 120) {
    score += 22;
    reasons.push("Aging content");
  } else if (ageDays >= 60) {
    score += 12;
    reasons.push("Needs freshness check");
  }

  if (updatedDays >= 180) {
    score += 18;
    reasons.push("Not updated recently");
  } else if (updatedDays >= 90) {
    score += 10;
    reasons.push("Update recommended");
  }

  if (views < 25) {
    score += 22;
    reasons.push("Very low views");
  } else if (views < 100) {
    score += 12;
    reasons.push("Low views");
  }

  if (engagement === 0) {
    score += 18;
    reasons.push("No engagement");
  } else if (engagement < 3) {
    score += 8;
    reasons.push("Low engagement");
  }

  const level =
    score >= 70 ? "critical" : score >= 45 ? "warning" : score >= 25 ? "watch" : "healthy";

  return {
    ...post,
    ageDays,
    updatedDays,
    views,
    comments,
    reactions,
    engagement,
    decayScore: Math.min(score, 100),
    decayLevel: level,
    decayReasons: reasons.length ? reasons : ["Healthy"],
  };
}

const LEVEL_VARIANT = {
  critical: "danger",
  warning: "warning",
  watch: "info",
  healthy: "success",
};

export default function ContentDecayPage() {
  const [posts, setPosts] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [indexability, setIndexability] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPosts: 0 });

  const fetchPosts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (search.trim()) params.set("search", search.trim());
      if (indexability !== "all") params.set("indexability", indexability);
      const response = await apiRequest(`/private/posts?${params.toString()}`);
      const rawPosts = Array.isArray(response.data) ? response.data : [];

      setPosts(rawPosts.map(analyzePost).sort((a, b) => b.decayScore - a.decayScore));
      setPagination(response.pagination || { totalPosts: 0 });
    } catch (err) {
      setError(err.message || "Unable to load content decay data");
    } finally {
      setLoading(false);
    }
  }, [indexability, page, search]);

  useEffect(() => {
    const timeout = window.setTimeout(fetchPosts, 0);
    return () => window.clearTimeout(timeout);
  }, [fetchPosts]);

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      const matchesFilter = filter === "all" || post.decayLevel === filter;
      const needle = search.toLowerCase();
      const matchesSearch =
        !needle ||
        (post.title || "").toLowerCase().includes(needle) ||
        (post.slug || "").toLowerCase().includes(needle) ||
        getCategoryLabel(post.category).toLowerCase().includes(needle);
      return matchesFilter && matchesSearch;
    });
  }, [filter, posts, search]);

  const stats = useMemo(() => {
    const critical = posts.filter((post) => post.decayLevel === "critical").length;
    const warning = posts.filter((post) => post.decayLevel === "warning").length;
    const watch = posts.filter((post) => post.decayLevel === "watch").length;
    const avgScore = posts.length
      ? Math.round(posts.reduce((sum, post) => sum + post.decayScore, 0) / posts.length)
      : 0;
    return { critical, warning, watch, avgScore };
  }, [posts]);

  const columns = useMemo(
    () => [
      {
        key: "post",
        label: "Post",
        width: "280px",
        render: (post) => (
          <div className="min-w-0 max-w-[260px]">
            <Link
              href={`/admin/blog/edit/${post._id}`}
              className="block truncate font-medium text-[#17211F] hover:text-[#0F5E63]"
            >
              {post.title}
            </Link>
            <p className="truncate font-mono text-[11px] text-[#5C6865]">/{post.slug}</p>
            <p className="mt-0.5 text-[11px] capitalize text-[#5C6865]">
              {post.status || "draft"} · {getCategoryLabel(post.category)}
            </p>
          </div>
        ),
      },
      {
        key: "risk",
        label: "Decay score",
        render: (post) => (
          <div className="flex items-center gap-2.5">
            <StatusBadge
              variant={LEVEL_VARIANT[post.decayLevel]}
              label={post.decayLevel}
              dot
            />
            <span className="tabular-nums text-[12px] font-medium text-[#17211F]">
              {post.decayScore}/100
            </span>
          </div>
        ),
      },
      {
        key: "signals",
        label: "Signals",
        render: (post) => (
          <div className="space-y-1">
            <p className="tabular-nums text-[12px] text-[#17211F]">
              {post.views} views · {post.engagement} engagements · {post.ageDays}d old
            </p>
            <p className="text-[11px] text-[#5C6865]">
              {post.decayReasons.join(" · ")}
            </p>
          </div>
        ),
      },
      {
        key: "indexing",
        label: "Indexing",
        render: (post) => (
          <StatusBadge
            variant={post.isNoIndex ? "danger" : "success"}
            label={post.isNoIndex ? "Noindex" : "Indexed"}
          />
        ),
      },
      {
        key: "updated",
        label: "Last updated",
        align: "right",
        render: (post) => (
          <span className="tabular-nums whitespace-nowrap text-[12px] text-[#5C6865]">
            {formatDate(post.updatedAt || post.createdAt)}
          </span>
        ),
      },
      {
        key: "actions",
        label: "Actions",
        align: "right",
        render: (post) => (
          <div className="inline-flex items-center justify-end gap-1">
            <Link
              href={`/admin/blog/view/${post.slug}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[#5C6865] hover:bg-[#F2F4F3] hover:text-[#17211F]"
              aria-label="Preview post"
            >
              <Eye size={14} />
            </Link>
            <Link
              href={`/admin/blog/edit/${post._id}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[#5C6865] hover:bg-[#EBF4F4] hover:text-[#0F5E63]"
              aria-label="Edit post"
            >
              <Edit3 size={14} />
            </Link>
          </div>
        ),
      },
    ],
    [],
  );

  return (
    <Frame>
      <PageHeader
        title="Content Decay"
        description="Identify stale or underperforming posts that need an update or internal links."
        actions={
          <Button variant="secondary" onClick={fetchPosts} disabled={loading}>
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            <span>Recalculate</span>
          </Button>
        }
        toolbar={
          <div className="flex w-full flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="inline-flex flex-wrap rounded-[6px] border border-[#E4E7E5] bg-white p-0.5">
              {["all", "critical", "warning", "watch", "healthy"].map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setFilter(level)}
                  className={`rounded-[4px] px-2.5 py-1 text-[12px] font-medium capitalize transition-colors ${
                    filter === level
                      ? "bg-[#EBF4F4] text-[#0F5E63]"
                      : "text-[#5C6865] hover:bg-[#F7F8F7] hover:text-[#17211F]"
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                aria-label="Filter decay content by search index status"
                value={indexability}
                onChange={(event) => {
                  setIndexability(event.target.value);
                  setPage(1);
                }}
                className="h-8 w-auto text-[13px]"
              >
                <option value="all">All index statuses</option>
                <option value="noindex">Noindex only</option>
                <option value="indexed">Indexed only</option>
              </Select>

              <div className="relative min-w-[210px] flex-1 sm:flex-initial">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#76827F]"
                />
                <Input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search title, slug, category..."
                  className="h-8 pl-8 text-[13px]"
                />
              </div>
            </div>
          </div>
        }
      />

      <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-5 sm:px-6">
        <div className="grid grid-cols-2 divide-y divide-[#E4E7E5] rounded-[8px] border border-[#E4E7E5] bg-white sm:grid-cols-4 sm:divide-y-0 sm:divide-x">
          <div className="p-4">
            <p className="text-[12px] font-medium text-[#5C6865]">Critical</p>
            <p className="tabular-nums mt-1 text-[20px] font-semibold text-[#B91C1C]">
              {stats.critical}
            </p>
            <p className="text-[12px] text-[#5C6865]">Highest refresh priority</p>
          </div>
          <div className="p-4">
            <p className="text-[12px] font-medium text-[#5C6865]">Warning</p>
            <p className="tabular-nums mt-1 text-[20px] font-semibold text-[#9A5209]">
              {stats.warning}
            </p>
            <p className="text-[12px] text-[#5C6865]">Review soon</p>
          </div>
          <div className="p-4">
            <p className="text-[12px] font-medium text-[#5C6865]">Watch</p>
            <p className="tabular-nums mt-1 text-[20px] font-semibold text-[#0F5E63]">
              {stats.watch}
            </p>
            <p className="text-[12px] text-[#5C6865]">Monitor performance</p>
          </div>
          <div className="p-4">
            <p className="text-[12px] font-medium text-[#5C6865]">Average score</p>
            <p className="tabular-nums mt-1 text-[20px] font-semibold text-[#17211F]">
              {stats.avgScore}/100
            </p>
            <p className="text-[12px] text-[#5C6865]">Current page sample</p>
          </div>
        </div>

        <DataTable
          columns={columns}
          rows={filteredPosts}
          loading={loading}
          error={error}
          onRetry={fetchPosts}
          pagination={{
            page: pagination.currentPage || page,
            totalPages: pagination.totalPages || 1,
            total: pagination.totalPosts || 0,
            limit: pagination.limit || 20,
            itemLabel: "posts",
            onPageChange: setPage,
          }}
          emptyProps={{
            icon: TrendingDown,
            title: "No posts matched this filter",
            description: "Try selecting another risk level or clearing your search.",
          }}
        />
      </div>
    </Frame>
  );
}