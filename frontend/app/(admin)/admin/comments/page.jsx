"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { MessageSquare, RefreshCw, Search, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import Frame from "@/components/admin/Frame/Frame";
import { apiRequest, formatDate } from "@/components/admin/api";
import {
  Button,
  ConfirmDialog,
  DataTable,
  Input,
  PageHeader,
  Panel,
  Select,
  StatusBadge,
} from "@/components/admin/ui";

const STATUS_OPTIONS = ["all", "approved", "pending", "spam", "trash"];

export default function CommentsPage() {
  const [comments, setComments] = useState([]);
  const [counts, setCounts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0 });
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [page, setPage] = useState(1);

  const countMap = useMemo(
    () =>
      counts.reduce((acc, item) => {
        acc[item.label] = item.value;
        return acc;
      }, {}),
    [counts]
  );

  const fetchComments = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (status !== "all") params.set("status", status);
      if (search.trim()) params.set("search", search.trim());

      const response = await apiRequest(`/comments?${params.toString()}`);

      setComments(Array.isArray(response.data) ? response.data : []);
      setCounts(Array.isArray(response.counts) ? response.counts : []);
      setPagination(response.pagination || { total: 0 });
    } catch (err) {
      setError(err.message || "Unable to load comments");
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    const timeout = window.setTimeout(fetchComments, 250);
    return () => window.clearTimeout(timeout);
  }, [fetchComments]);

  const updateStatus = useCallback(
    async (commentId, nextStatus) => {
      try {
        setBusyId(commentId);
        const response = await apiRequest(`/comments/${commentId}`, {
          method: "PATCH",
          body: JSON.stringify({ status: nextStatus }),
        });

        setComments((prev) =>
          prev.map((comment) =>
            comment._id === commentId ? response.data || comment : comment
          )
        );
        toast.success(`Comment marked ${nextStatus}`);
        fetchComments();
      } catch (err) {
        toast.error(err.message || "Unable to update comment");
      } finally {
        setBusyId("");
      }
    },
    [fetchComments]
  );

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      setBusyId(deleteTarget._id);
      await apiRequest(`/comments/${deleteTarget._id}`, { method: "DELETE" });
      setComments((prev) =>
        prev.filter((comment) => comment._id !== deleteTarget._id)
      );
      toast.success("Comment deleted");
      setDeleteTarget(null);
      fetchComments();
    } catch (err) {
      toast.error(err.message || "Unable to delete comment.");
    } finally {
      setDeleting(false);
      setBusyId("");
    }
  };

  const columns = useMemo(
    () => [
      {
        key: "comment",
        header: "Comment",
        cellClassName: "min-w-[280px] max-w-[440px]",
        render: (comment) => (
          <div>
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[#17211F]">
                {comment.authorName}
              </span>
              <span className="text-[12px] text-[#5C6865]">
                {comment.email}
              </span>
            </div>
            <p className="line-clamp-3 text-[13px] leading-relaxed text-[#5C6865]">
              {comment.comment}
            </p>
          </div>
        ),
      },
      {
        key: "post",
        header: "Post",
        render: (comment) => (
          <div>
            <p className="max-w-[220px] truncate font-medium text-[#17211F]">
              {comment.postID?.title || comment.postSlug}
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-[#76827F]">
              /{comment.postID?.slug || comment.postSlug}
            </p>
          </div>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: (comment) => (
          <div className="flex flex-col items-start gap-1.5">
            <StatusBadge status={comment.status} dot />
            <Select
              value={comment.status}
              disabled={busyId === comment._id}
              onChange={(event) => updateStatus(comment._id, event.target.value)}
              aria-label={`Change status for ${comment.authorName}`}
              className="h-7 w-auto min-w-[116px] py-0 text-[12px] capitalize"
            >
              {STATUS_OPTIONS.filter((item) => item !== "all").map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </Select>
          </div>
        ),
      },
      {
        key: "createdAt",
        header: "Date",
        cellClassName: "whitespace-nowrap text-[12px] text-[#5C6865] tabular-nums",
        render: (comment) => formatDate(comment.createdAt),
      },
      {
        key: "actions",
        header: "Actions",
        headerClassName: "text-right",
        cellClassName: "text-right whitespace-nowrap",
        render: (comment) => (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={busyId === comment._id}
            onClick={() => setDeleteTarget(comment)}
            aria-label={`Delete comment by ${comment.authorName}`}
            title="Delete comment"
            className="h-8 w-8 p-0 text-[#B91C1C] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        ),
      },
    ],
    [busyId, updateStatus]
  );

  return (
    <Frame>
      <PageHeader
        title="Comments"
        description="Review reader comments, change moderation status, and remove spam."
        meta={`${pagination.total || 0} comments`}
        actions={
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={fetchComments}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        }
      />

      <div className="mx-auto max-w-[1440px] space-y-5 p-4 sm:p-6">
        <div className="overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
          <div className="grid grid-cols-2 divide-y divide-[#E4E7E5] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            {[
              ["Total", pagination.total || 0, "All comments"],
              ["Approved", countMap.approved || 0, "Visible on articles"],
              ["Pending", countMap.pending || 0, "Awaiting review"],
              ["Spam", countMap.spam || 0, "Flagged as spam"],
            ].map(([label, value, sub]) => (
              <div key={label} className="px-4 py-3.5">
                <div className="text-[11px] font-medium text-[#5C6865]">
                  {label}
                </div>
                <div className="mt-1 text-[22px] font-semibold text-[#17211F] tabular-nums">
                  {value}
                </div>
                <div className="mt-0.5 text-[11px] text-[#76827F]">{sub}</div>
              </div>
            ))}
          </div>
        </div>

        <Panel
          title="Moderation queue"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-0.5">
                {STATUS_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => {
                      setStatus(option);
                      setPage(1);
                    }}
                    className={`rounded-[4px] px-2.5 py-1 text-[12px] font-medium capitalize transition-colors ${
                      status === option
                        ? "border border-[#E4E7E5] bg-[#FFFFFF] text-[#17211F]"
                        : "border border-transparent text-[#5C6865] hover:text-[#17211F]"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>

              <div className="relative w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#76827F]" />
                <Input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search author, email, slug..."
                  className="pl-9"
                />
              </div>
            </div>
          }
          bodyClassName="p-0"
        >
          <DataTable
            columns={columns}
            rows={comments}
            loading={loading}
            error={error}
            onRetry={fetchComments}
            stickyFirst
            stickyLast
            className="border-0 rounded-none"
            pagination={{
              page: pagination.page || page,
              totalPages: pagination.totalPages || 1,
              total: pagination.total || 0,
              limit: pagination.limit || 20,
              itemLabel: "comments",
              onPageChange: setPage,
            }}
            emptyProps={{
              icon: MessageSquare,
              title: "No comments found",
              description: "No reader comments match the selected filters.",
            }}
          />
        </Panel>

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="Delete comment"
          description={`Permanently delete the comment by "${
            deleteTarget?.authorName || "this author"
          }"?`}
          confirmLabel="Delete"
          variant="danger"
          loading={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    </Frame>
  );
}