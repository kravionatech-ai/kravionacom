"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Bot,
  User,
  Search,
  RefreshCw,
  Trash2,
  ExternalLink,
  Globe,
  Clock,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "react-toastify";
import { apiRequest } from "@/components/admin/api";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  MetricStripSkeleton,
  PageHeader,
  Panel,
  Select,
  SkeletonBlock,
  StatusBadge,
} from "@/components/admin/ui";

const TYPE_VARIANT = {
  greeting: "success",
  restricted: "danger",
  unmatched: "warning",
  "local-rag": "info",
};

const TYPE_LABEL = {
  gemini: "Gemini", openai: "OpenAI", page_context_engine: "Page guide", verified_knowledge_engine: "Knowledge base", "local-slm": "Local model",
  greeting: "Greeting",
  restricted: "Restricted",
  unmatched: "Unmatched",
  "local-rag": "Factual RAG",
};

export default function ChatbotLogsPage() {
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({
    totalQueries: 0,
    todayQueries: 0,
    uniqueIps: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedType, setSelectedType] = useState("all");
  const [expandedLogId, setExpandedLogId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchLogs = useCallback(
    async (pageToLoad = 1) => {
      setLoading(true);
      setError("");
      try {
        const queryParams = new URLSearchParams({
          page: pageToLoad,
          limit: 15,
          search: search.trim(),
          responseType: selectedType,
        });

        const res = await apiRequest(
          `admin/chatbot/logs?${queryParams.toString()}`, { fresh: true }
        );
        if (res.success) {
          setLogs(res.data || []);
          setPagination(
            res.pagination || { page: 1, limit: 15, total: 0, totalPages: 1 }
          );
          if (res.stats) setStats(res.stats);
        }
      } catch (err) {
        setError(err.message || "Failed to load chatbot logs.");
      } finally {
        setLoading(false);
      }
    },
    [search, selectedType]
  );

  useEffect(() => {
    const id = window.setTimeout(() => fetchLogs(1), search ? 250 : 0);
    return () => window.clearTimeout(id);
  }, [fetchLogs, search]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await apiRequest(`admin/chatbot/logs/${deleteTarget._id}`, {
        method: "DELETE",
      });
      await fetchLogs(logs.length === 1 ? Math.max(1, pagination.page - 1) : pagination.page);
      toast.success("Chat log removed");
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.message || "Failed to delete log");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="AI Chatbot Logs"
        description="Review visitor questions, client IP addresses, AI responses, and cited pages."
        meta={`${stats.totalQueries} total queries`}
        actions={
          <Button
            type="button"
            variant="secondary"
            size="md"
            disabled={loading}
            onClick={() => fetchLogs(pagination.page)}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        }
      />

      <div className="mx-auto max-w-[1440px] space-y-5 p-4 sm:p-6">
        <div role="status" className="sr-only">{loading ? "Loading conversations…" : `${pagination.total} conversations found`}</div>
        {loading && logs.length === 0 ? (
          <MetricStripSkeleton count={3} />
        ) : (
          <div className="overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
            <div className="grid grid-cols-1 divide-y divide-[#E4E7E5] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <div className="px-4 py-3.5">
                <div className="text-[11px] font-medium text-[#5C6865]">
                  Total queries
                </div>
                <div className="mt-1 text-[22px] font-semibold text-[#17211F] tabular-nums">
                  {stats.totalQueries}
                </div>
                <div className="mt-0.5 text-[11px] text-[#76827F]">
                  All queries recorded in database
                </div>
              </div>

              <div className="px-4 py-3.5">
                <div className="text-[11px] font-medium text-[#5C6865]">
                  Queries today
                </div>
                <div className="mt-1 text-[22px] font-semibold text-[#0F5E63] tabular-nums">
                  {stats.todayQueries}
                </div>
                <div className="mt-0.5 text-[11px] text-[#76827F]">
                  Visitor queries since midnight
                </div>
              </div>

              <div className="px-4 py-3.5">
                <div className="text-[11px] font-medium text-[#5C6865]">
                  Unique IPs
                </div>
                <div className="mt-1 text-[22px] font-semibold text-[#17211F] tabular-nums">
                  {stats.uniqueIps}
                </div>
                <div className="mt-0.5 text-[11px] text-[#76827F]">
                  Distinct visitor IP addresses
                </div>
              </div>
            </div>
          </div>
        )}

        <Panel
          title="Conversations"
          description="Search visitor questions and inspect the reply."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#76827F]" />
                <Input
                  type="text"
                  placeholder="Search query, reply, or IP..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>

              <Select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                aria-label="Filter response type"
                className="w-auto min-w-[160px]"
              >
                <option value="all">All response types</option>
                {Object.entries(TYPE_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </Select>
            </div>
          }
          bodyClassName="p-0"
        >
          {error && logs.length === 0 ? (
            <div className="p-6">
              <ErrorState
                title="Could not load chatbot logs"
                message={error}
                onRetry={() => fetchLogs(pagination.page)}
              />
            </div>
          ) : loading && logs.length === 0 ? (
            <div className="space-y-3 p-5">
              {[0, 1, 2].map((row) => (
                <div key={row} className="space-y-3 rounded-xl border border-[#E4E7E5] p-4">
                  <SkeletonBlock className="h-3 w-24" />
                  <SkeletonBlock className="h-4 w-2/3" />
                  <SkeletonBlock className="h-3 w-5/6" />
                </div>
              ))}
            </div>
          ) : logs.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Bot}
                title="No chatbot logs found"
                description="When visitors interact with the assistant, conversation logs appear here."
              />
            </div>
          ) : (
            <div className="divide-y divide-[#E4E7E5]">
              {logs.map((log) => {
                const isExpanded = expandedLogId === log._id;
                const formattedTime = new Date(log.createdAt).toLocaleString(
                  "en-IN",
                  {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  }
                );

                return (
                  <div
                    key={log._id}
                    className="p-4 transition-colors hover:bg-[#F7F8F7]/60"
                  >
                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E4E7E5] bg-[#F2F4F3] px-2 py-0.5 font-mono text-[11px] font-medium text-[#17211F]">
                          <Globe className="h-3 w-3 text-[#5C6865]" />
                          IP: {log.ip || "unknown"}
                        </span>
                        <StatusBadge
                          variant={TYPE_VARIANT[log.responseType] || "info"}
                          label={TYPE_LABEL[log.responseType] || "Factual RAG"}
                        />
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#5C6865] tabular-nums">
                          <Clock className="h-3 w-3" />
                          {formattedTime}
                        </span>
                      </div>

                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteTarget(log)}
                        title="Delete log record"
                        aria-label="Delete log record"
                        className="h-8 w-8 self-end p-0 text-[#B91C1C] hover:bg-[#FEF2F2] hover:text-[#B91C1C] sm:self-auto"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                      <div className="rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-3">
                        <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5C6865]">
                          <User className="h-3.5 w-3.5 text-[#0F5E63]" />
                          User query
                        </div>
                        <p className="break-words text-[13px] font-medium text-[#17211F]">
                          {log.query}
                        </p>
                      </div>

                      <div className="rounded-[6px] border border-[#0F5E63]/15 bg-[#EBF4F4]/50 p-3">
                        <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#0F5E63]">
                          <Bot className="h-3.5 w-3.5 text-[#0F5E63]" />
                          AI response
                        </div>
                        <p
                          className={`whitespace-pre-line break-words text-[13px] text-[#17211F] ${
                            !isExpanded ? "line-clamp-3" : ""
                          }`}
                        >
                          {log.reply}
                        </p>
                        {log.reply && log.reply.length > 180 ? (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedLogId(isExpanded ? null : log._id)
                            }
                            className="mt-1.5 text-[12px] font-medium text-[#0F5E63] hover:underline"
                          >
                            {isExpanded ? "Show less" : "Show full response"}
                          </button>
                        ) : null}
                      </div>
                    </div>

                    {log.sources && log.sources.length > 0 ? (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-medium text-[#5C6865]">
                          Cited pages:
                        </span>
                        {log.sources.map((src, i) => (
                          <a
                            key={i}
                            href={`https://kraviona.com${src.url}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-[6px] border border-[#E4E7E5] bg-[#FFFFFF] px-2 py-0.5 text-[11px] font-medium text-[#0F5E63] transition-colors hover:border-[#0F5E63]"
                          >
                            <span>{src.title}</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}

          {pagination.totalPages > 1 ? (
            <div className="sticky bottom-0 z-10 flex items-center justify-between border-t border-[#E4E7E5] bg-[#FFFFFF] px-4 py-2.5">
              <span className="text-[12px] text-[#5C6865] tabular-nums">
                Page {pagination.page} of {pagination.totalPages} (
                {pagination.total} logs)
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={pagination.page <= 1 || loading}
                  onClick={() => fetchLogs(pagination.page - 1)}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={
                    pagination.page >= pagination.totalPages || loading
                  }
                  onClick={() => fetchLogs(pagination.page + 1)}
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ) : null}
        </Panel>

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="Delete chat log"
          description="This chatbot log record will be permanently removed from the database."
          confirmLabel="Delete"
          variant="danger"
          loading={deleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    </>
  );
}