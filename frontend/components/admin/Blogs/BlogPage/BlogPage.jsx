"use client";

import NextImage from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import { Bell, Edit, Eye, FileText, Plus, RefreshCw, Search, Send, Trash2 } from "lucide-react";
import { apiRequest } from "@/components/admin/api";
import {
  Button,
  ConfirmDialog,
  DataTable,
  Input,
  PageHeader,
  Select,
  StatusBadge,
} from "@/components/admin/ui";

const formatPostDate = (post) => {
  const value =
    (post.status || "").toLowerCase() === "scheduled"
      ? post.scheduledAt
      : post.publishedAt || post.createdAt;
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export default function BlogPage() {
  const [posts, setPosts] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [indexability, setIndexability] = useState("all");
  const [categories, setCategories] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [contentTypeFilter, setContentTypeFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [bulkConfirm, setBulkConfirm] = useState(null);
  const [busyAction, setBusyAction] = useState(false);
  const [pushStats, setPushStats] = useState(null);
  const [pushBusyId, setPushBusyId] = useState("");

  const [pagination, setPagination] = useState({
    totalPosts: 0,
    currentPage: 1,
    totalPages: 0,
    limit: 20,
    statusCounts: { published: 0, draft: 0, scheduled: 0, archived: 0 },
    indexabilityCounts: { noIndex: 0 },
  });

  const loadPushStats = useCallback(async () => {
    try {
      const res = await apiRequest("/push/blog/stats", { fresh: true });
      if (res?.data) setPushStats(res.data);
    } catch {
      // Non-blocking if push stats unavailable
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest("/categories")
      .then((res) => {
        if (active && Array.isArray(res?.data)) setCategories(res.data);
      })
      .catch(() => {});
    apiRequest("/push/blog/stats", { fresh: true })
      .then((res) => {
        if (active && res?.data) setPushStats(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSendTestPush = async () => {
    try {
      setPushBusyId("test");
      const res = await apiRequest("/push/blog/test", { method: "POST" });
      toast.success(res?.message || "Test push processed.");
      await loadPushStats();
    } catch (err) {
      toast.error(err?.message || "Unable to send test push.");
    } finally {
      setPushBusyId("");
    }
  };

  const handleSendPostPush = useCallback(
    async (post) => {
      if (!post?._id) return;
      try {
        setPushBusyId(post._id);
        const res = await apiRequest(`/push/blog/send/${post._id}`, {
          method: "POST",
          body: JSON.stringify({ force: true }),
        });
        toast.success(res?.message || "Blog push notification sent.");
        await loadPushStats();
      } catch (err) {
        toast.error(err?.message || "Failed to send blog push notification.");
      } finally {
        setPushBusyId("");
      }
    },
    [loadPushStats],
  );

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [searchInput]);

  const fetchPosts = useCallback(
    async (signal) => {
      const timeoutController = new AbortController();
      const timeout = window.setTimeout(() => timeoutController.abort(), 12000);
      const requestSignal =
        signal && typeof AbortSignal.any === "function"
          ? AbortSignal.any([signal, timeoutController.signal])
          : timeoutController.signal;

      try {
        setLoading(true);
        setError("");
        const params = new URLSearchParams({
          page: String(page),
          limit: "20",
        });
        if (search.trim()) params.set("search", search.trim());
        if (status !== "all") params.set("status", status);
        if (indexability !== "all") params.set("indexability", indexability);
        if (categoryFilter !== "all") params.set("category", categoryFilter);
        if (contentTypeFilter !== "all") params.set("contentType", contentTypeFilter);

        const data = await apiRequest(`/private/posts?${params.toString()}`, {
          signal: requestSignal,
        });
        const nextPagination = data.pagination || {
          totalPosts: 0,
          currentPage: page,
          totalPages: 0,
          limit: 20,
          statusCounts: {},
          indexabilityCounts: {},
        };

        if (nextPagination.totalPages > 0 && page > nextPagination.totalPages) {
          setPage(nextPagination.totalPages);
          return;
        }

        setPosts(Array.isArray(data.data) ? data.data : []);
        setPagination(nextPagination);
        setSelectedIds([]);
      } catch (err) {
        if (err.name === "AbortError" && signal?.aborted) return;
        setError(
          timeoutController.signal.aborted
            ? "Posts request timed out. Check the API connection and retry."
            : err.message || "Unable to load blog posts.",
        );
      } finally {
        window.clearTimeout(timeout);
        if (!signal?.aborted) setLoading(false);
      }
    },
    [categoryFilter, contentTypeFilter, indexability, page, search, status],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => fetchPosts(controller.signal), 0);
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [fetchPosts]);

  const confirmSingleDelete = async () => {
    if (!deleteTarget) return;
    setBusyAction(true);
    try {
      await apiRequest(`/post/${deleteTarget._id}`, { method: "DELETE" });
      toast.success("Post deleted.");
      setDeleteTarget(null);
      if (posts.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await fetchPosts();
      }
    } catch (err) {
      toast.error(err.message || "Failed to delete post.");
    } finally {
      setBusyAction(false);
    }
  };

  const executeBulkAction = async () => {
    if (!bulkConfirm || selectedIds.length === 0) return;
    setBusyAction(true);
    try {
      if (bulkConfirm.type === "delete") {
        await Promise.all(
          selectedIds.map((id) => apiRequest(`/post/${id}`, { method: "DELETE" })),
        );
        toast.success(`Deleted ${selectedIds.length} post(s).`);
      } else if (bulkConfirm.type === "status") {
        await Promise.all(
          selectedIds.map((id) =>
            apiRequest(`/post/${id}`, {
              method: "PATCH",
              body: JSON.stringify({ status: bulkConfirm.value }),
            }),
          ),
        );
        toast.success(
          `Updated ${selectedIds.length} post(s) to ${bulkConfirm.value}.`,
        );
      }
      setBulkConfirm(null);
      setSelectedIds([]);
      await fetchPosts();
    } catch (err) {
      toast.error(err.message || "Bulk operation failed.");
    } finally {
      setBusyAction(false);
    }
  };

  const statusTabs = useMemo(
    () => [
      { value: "all", label: "All", count: pagination.totalPosts || 0 },
      { value: "published", label: "Published", count: pagination.statusCounts?.published || 0 },
      { value: "draft", label: "Drafts", count: pagination.statusCounts?.draft || 0 },
      { value: "scheduled", label: "Scheduled", count: pagination.statusCounts?.scheduled || 0 },
      { value: "archived", label: "Archived", count: pagination.statusCounts?.archived || 0 },
    ],
    [pagination],
  );

  const columns = useMemo(
    () => [
      {
        key: "title",
        label: "Post",
        width: "300px",
        render: (post) => (
          <div className="flex min-w-0 items-center gap-3">
            {post.featuredImage?.url ? (
              <NextImage width={56} height={36} unoptimized
                src={post.featuredImage.url}
                alt=""
                className="h-9 w-14 shrink-0 rounded-[4px] border border-[#E4E7E5] object-cover"
              />
            ) : (
              <span className="flex h-9 w-14 shrink-0 items-center justify-center rounded-[4px] border border-[#E4E7E5] bg-[#F7F8F7] text-[11px] text-[#76827F]">
                No img
              </span>
            )}
            <div className="min-w-0 max-w-[260px]">
              <Link
                href={`/admin/blog/edit/${post._id}`}
                className="block truncate font-medium text-[#17211F] hover:text-[#0F5E63]"
              >
                {post.title || "Untitled"}
              </Link>
              <span className="block truncate font-mono text-[11px] text-[#5C6865]">
                /{post.category?.slug ? `${post.category.slug}/` : ""}
                {post.slug || ""}
              </span>
            </div>
          </div>
        ),
      },
      {
        key: "category",
        label: "Category",
        render: (post) =>
          post.category?.name ? (
            <span className="text-[13px] text-[#17211F]">{post.category.name}</span>
          ) : (
            <span className="text-[12px] text-[#76827F]">Uncategorized</span>
          ),
      },
      {
        key: "contentType",
        label: "Type",
        render: (post) => (
          <span className="text-[12px] capitalize text-[#5C6865]">
            {post.contentType || "blog"}
          </span>
        ),
      },
      {
        key: "seo",
        label: "Indexing",
        render: (post) =>
          post.isNoIndex ? (
            <StatusBadge variant="danger" label="Noindex" />
          ) : (
            <StatusBadge variant="success" label="Indexed" />
          ),
      },
      {
        key: "author",
        label: "Author",
        render: (post) => (
          <span className="text-[13px] text-[#5C6865]">
            {post.author?.name || "Unknown"}
          </span>
        ),
      },
      {
        key: "status",
        label: "Status",
        render: (post) => <StatusBadge status={post.status} dot />,
      },
      {
        key: "date",
        label: "Date",
        align: "right",
        render: (post) => (
          <span className="tabular-nums whitespace-nowrap text-[12px] text-[#5C6865]">
            {formatPostDate(post)}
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
              href={`/admin/blog/view/${post._id}`}
              title="Preview post"
              aria-label={`Preview ${post.title || "post"}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[#5C6865] transition-colors hover:bg-[#F2F4F3] hover:text-[#17211F]"
            >
              <Eye size={14} />
            </Link>
            <Link
              href={`/admin/blog/edit/${post._id}`}
              title="Edit post"
              aria-label={`Edit ${post.title || "post"}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[#5C6865] transition-colors hover:bg-[#EBF4F4] hover:text-[#0F5E63]"
            >
              <Edit size={14} />
            </Link>
            {(post.status || "").toLowerCase() === "published" && (
              <button
                type="button"
                onClick={() => handleSendPostPush(post)}
                disabled={pushBusyId === post._id}
                title="Send browser push notification to subscribers"
                aria-label={`Send push alert for ${post.title || "post"}`}
                className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[#5C6865] transition-colors hover:bg-[#EBF4F4] hover:text-[#0F5E63] disabled:opacity-50"
              >
                <Send size={13.5} />
              </button>
            )}
            <button
              type="button"
              onClick={() => setDeleteTarget(post)}
              title="Delete post"
              aria-label={`Delete ${post.title || "post"}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[#5C6865] transition-colors hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ),
      },
    ],
    [handleSendPostPush, pushBusyId],
  );

  const hasActiveFilters =
    search !== "" ||
    status !== "all" ||
    indexability !== "all" ||
    categoryFilter !== "all" ||
    contentTypeFilter !== "all";

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setStatus("all");
    setIndexability("all");
    setCategoryFilter("all");
    setContentTypeFilter("all");
    setPage(1);
  };

  return (
    <>
      <PageHeader
        title="All Posts"
        description="Manage published articles, drafts, scheduled posts, and indexing status."
        meta={
          <div className="flex flex-wrap items-center gap-2">
            <span className="tabular-nums rounded-[6px] border border-[#E4E7E5] bg-white px-2 py-0.5 text-[12px] font-medium text-[#5C6865]">
              {pagination.totalPosts || 0} total
            </span>
            {pushStats && (
              <span className="inline-flex items-center gap-1 rounded-[6px] border border-[#E4E7E5] bg-[#EBF4F4] px-2 py-0.5 text-[12px] font-medium text-[#0F5E63]">
                <Bell size={11.5} />
                {pushStats.activeSubscribers || 0} push subscribers
              </span>
            )}
          </div>
        }
        actions={
          <>
            <Button
              variant="secondary"
              onClick={handleSendTestPush}
              disabled={pushBusyId === "test"}
              title="Send test push alert to active browser subscribers"
            >
              <Bell size={14} />
              <span>{pushBusyId === "test" ? "Sending..." : "Test Push"}</span>
            </Button>
            <Button
              variant="secondary"
              onClick={() => fetchPosts()}
              disabled={loading}
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              <span>Refresh</span>
            </Button>
            <Link
              href="/admin/blog/new"
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[#C9502F] px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-[#AF4224]"
            >
              <Plus size={15} />
              <span>New post</span>
            </Link>
          </>
        }
        toolbar={
          <div className="flex w-full flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-wrap items-center gap-1 rounded-[6px] border border-[#E4E7E5] bg-white p-0.5">
              {statusTabs.map((tab) => {
                const active = status === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => {
                      setPage(1);
                      setStatus(tab.value);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors ${
                      active
                        ? "bg-[#EBF4F4] text-[#0F5E63]"
                        : "text-[#5C6865] hover:bg-[#F7F8F7] hover:text-[#17211F]"
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.value === "all" || active ? (
                      <span className="tabular-nums text-[11px] opacity-75">
                        {tab.count}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-52">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#76827F]"
                />
                <Input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search title or author..."
                  className="h-8 pl-8 text-[13px]"
                />
              </div>

              <Select
                aria-label="Filter posts by category"
                value={categoryFilter}
                onChange={(event) => {
                  setPage(1);
                  setCategoryFilter(event.target.value);
                }}
                className="h-8 w-auto max-w-[180px] text-[13px]"
              >
                <option value="all">All categories</option>
                {categories.map((cat) => (
                  <option key={cat._id || cat.slug} value={cat.slug || cat.name}>
                    {cat.name}
                  </option>
                ))}
              </Select>

              <Select
                aria-label="Filter posts by content type"
                value={contentTypeFilter}
                onChange={(event) => {
                  setPage(1);
                  setContentTypeFilter(event.target.value);
                }}
                className="h-8 w-auto max-w-[180px] text-[13px]"
              >
                <option value="all">All types</option>
                <option value="blog">Blog posts</option>
                <option value="news">News articles</option>
              </Select>

              <Select
                aria-label="Filter posts by search index status"
                value={indexability}
                onChange={(event) => {
                  setPage(1);
                  setIndexability(event.target.value);
                }}
                className="h-8 w-auto max-w-[180px] text-[13px]"
              >
                <option value="all">
                  All indexing ({pagination.indexabilityCounts?.noIndex || 0} noindex)
                </option>
                <option value="indexed">Indexed only</option>
                <option value="noindex">Noindex only</option>
              </Select>

              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  Reset
                </Button>
              )}
            </div>
          </div>
        }
      />

      <div className="mx-auto max-w-[1440px] px-4 py-4 sm:px-6">
        <DataTable
          columns={columns}
          rows={posts}
          loading={loading}
          error={error}
          onRetry={() => fetchPosts()}
          selectable
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          bulkActions={
            <>
              <button
                type="button"
                onClick={() =>
                  setBulkConfirm({ type: "status", value: "published" })
                }
                className="inline-flex h-7 items-center rounded-[6px] bg-white/15 px-2.5 text-[12px] font-medium text-white transition-colors hover:bg-white/25"
              >
                Publish
              </button>
              <button
                type="button"
                onClick={() => setBulkConfirm({ type: "status", value: "draft" })}
                className="inline-flex h-7 items-center rounded-[6px] bg-white/15 px-2.5 text-[12px] font-medium text-white transition-colors hover:bg-white/25"
              >
                Move to draft
              </button>
              <button
                type="button"
                onClick={() => setBulkConfirm({ type: "delete" })}
                className="inline-flex h-7 items-center gap-1 rounded-[6px] bg-[#B91C1C] px-2.5 text-[12px] font-medium text-white transition-colors hover:bg-[#991B1B]"
              >
                <Trash2 size={12} />
                Delete
              </button>
            </>
          }
          pagination={{
            page: pagination.currentPage || page,
            totalPages: pagination.totalPages || 0,
            total: pagination.totalPosts || 0,
            limit: pagination.limit || 20,
            itemLabel: "posts",
            onPageChange: setPage,
          }}
          emptyProps={{
            icon: FileText,
            title: hasActiveFilters ? "No matching posts" : "No posts yet",
            description: hasActiveFilters
              ? "Try clearing or adjusting your active search and filters."
              : "Create your first article or tech news post to start publishing.",
            action: hasActiveFilters ? (
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              <Link
                href="/admin/blog/new"
                className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[#C9502F] px-3.5 text-[13px] font-medium text-white hover:bg-[#AF4224]"
              >
                <Plus size={15} />
                New post
              </Link>
            ),
          }}
        />
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete post?"
        description={`"${deleteTarget?.title || "This post"}" will be permanently removed. This action cannot be undone.`}
        confirmLabel="Delete post"
        variant="danger"
        loading={busyAction}
        onConfirm={confirmSingleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(bulkConfirm)}
        title={
          bulkConfirm?.type === "delete"
            ? `Delete ${selectedIds.length} selected post(s)?`
            : `Update ${selectedIds.length} selected post(s)?`
        }
        description={
          bulkConfirm?.type === "delete"
            ? "Selected posts will be permanently removed. This action cannot be undone."
            : `All selected posts will be updated to status "${bulkConfirm?.value}".`
        }
        confirmLabel={bulkConfirm?.type === "delete" ? "Delete selected" : "Confirm update"}
        variant={bulkConfirm?.type === "delete" ? "danger" : "primary"}
        loading={busyAction}
        onConfirm={executeBulkAction}
        onCancel={() => setBulkConfirm(null)}
      />
    </>
  );
}