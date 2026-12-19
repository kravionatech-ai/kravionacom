"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Download, Mail, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import { toast } from "react-toastify";
import { apiRequest, formatDate } from "@/components/admin/api";
import {
  Button,
  ConfirmDialog,
  DataTable,
  Field,
  Input,
  PageHeader,
  Panel,
  StatusBadge,
  StickySaveBar,
} from "@/components/admin/ui";

function AddSubscriberModal({ email, onEmailChange, onClose, onSubmit, saving }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211F]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-subscriber-title"
    >
      <div className="flex w-full max-w-md flex-col overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
        <div className="flex items-center justify-between border-b border-[#E4E7E5] px-5 py-3.5">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#5C6865]">
              Newsletter
            </p>
            <h2
              id="add-subscriber-title"
              className="mt-0.5 text-[15px] font-semibold text-[#17211F]"
            >
              Add subscriber
            </h2>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Close"
            className="h-8 w-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={onSubmit} className="p-5">
          <Field label="Email" required>
            <Input
              autoFocus
              required
              type="email"
              value={email}
              onChange={(event) => onEmailChange(event.target.value)}
              placeholder="subscriber@example.com"
            />
          </Field>
        </form>

        <StickySaveBar
          dirty={Boolean(email.trim())}
          saving={saving}
          onSave={onSubmit}
          onCancel={onClose}
          saveLabel="Add subscriber"
          cancelLabel="Cancel"
          dirtyLabel="Ready to add subscriber"
          cleanLabel="Enter an email address"
          className="border-t border-[#E4E7E5] rounded-none"
        />
      </div>
    </div>
  );
}

export default function MainNewslettersPage() {
  const [subscribers, setSubscribers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [addOpen, setAddOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [page, setPage] = useState(1);

  const fetchSubscribers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "All") params.set("status", statusFilter);

      const result = await apiRequest(`/newslatter?${params.toString()}`);
      setSubscribers(Array.isArray(result.data) ? result.data : []);
      setPagination(result.pagination || null);
    } catch (err) {
      setError(err.message || "Could not load subscribers.");
      setSubscribers([]);
      setPagination(null);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    const timeout = window.setTimeout(fetchSubscribers, search.trim() ? 250 : 0);
    return () => window.clearTimeout(timeout);
  }, [fetchSubscribers, search]);

  const stats = useMemo(() => {
    const active = subscribers.filter(
      (subscriber) => subscriber.status !== "subscriber_blocked"
    ).length;
    const blocked = subscribers.filter(
      (subscriber) => subscriber.status === "subscriber_blocked"
    ).length;
    const latest = subscribers[0]?.createdAt
      ? formatDate(subscribers[0].createdAt)
      : "—";

    return {
      total: pagination?.total ?? subscribers.length,
      active,
      blocked,
      latest,
    };
  }, [pagination, subscribers]);

  const handleAdd = async (event) => {
    if (event) event.preventDefault();
    if (!email.trim()) return;

    setSaving(true);
    try {
      await apiRequest("/newslatter", {
        method: "POST",
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      await fetchSubscribers();
      setEmail("");
      setAddOpen(false);
      toast.success("Subscriber added");
    } catch (err) {
      toast.error(err.message || "Unable to add subscriber");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/newslatter/${deleteTarget._id}`, {
        method: "DELETE",
      });
      toast.success("Subscriber deleted");
      setDeleteTarget(null);
      await fetchSubscribers();
    } catch (err) {
      toast.error(err.message || "Delete failed");
    } finally {
      setDeleting(false);
    }
  };

  const exportCsv = () => {
    const headers = ["Email", "Status", "Created"];
    const rows = subscribers.map((subscriber) => [
      subscriber.email,
      subscriber.status,
      formatDate(subscriber.createdAt),
    ]);
    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((cell) => `"${String(cell || "").replaceAll('"', '""')}"`)
          .join(",")
      )
      .join("\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8;" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "kraviona-newsletter-subscribers.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const columns = useMemo(
    () => [
      {
        key: "email",
        header: "Email",
        cellClassName: "min-w-[260px] font-medium text-[#17211F]",
        render: (subscriber) => subscriber.email,
      },
      {
        key: "status",
        header: "Status",
        render: (subscriber) => {
          const isBlocked = subscriber.status === "subscriber_blocked";
          return (
            <StatusBadge
              variant={isBlocked ? "danger" : "success"}
              label={(subscriber.status || "subscriber").replace("_", " ")}
              dot
            />
          );
        },
      },
      {
        key: "createdAt",
        header: "Created",
        cellClassName: "whitespace-nowrap text-[12px] text-[#5C6865] tabular-nums",
        render: (subscriber) => formatDate(subscriber.createdAt),
      },
      {
        key: "actions",
        header: "Actions",
        headerClassName: "text-right",
        cellClassName: "text-right whitespace-nowrap",
        render: (subscriber) => (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setDeleteTarget(subscriber)}
            title="Delete subscriber"
            aria-label={`Delete ${subscriber.email}`}
            className="h-8 w-8 p-0 text-[#B91C1C] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        ),
      },
    ],
    []
  );

  return (
    <>
      <PageHeader
        title="Newsletter Subscribers"
        description="Manage audience subscribers, filter status, and export CSV lists."
        meta={`${stats.total} subscribers`}
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={fetchSubscribers}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={exportCsv}
              disabled={!subscribers.length}
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </Button>
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => setAddOpen(true)}
            >
              <Plus className="h-4 w-4" />
              Add subscriber
            </Button>
          </>
        }
      />

      <div className="mx-auto max-w-[1440px] space-y-5 p-4 sm:p-6">
        <div className="overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
          <div className="grid grid-cols-2 divide-y divide-[#E4E7E5] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            {[
              ["Total subscribers", loading ? "—" : stats.total, "Matching API filter"],
              ["Active (page)", loading ? "—" : stats.active, "Subscribed addresses"],
              ["Blocked (page)", loading ? "—" : stats.blocked, "Opted out / blocked"],
              ["Latest signup", loading ? "—" : stats.latest, "Most recent on page"],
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
          title="Audience list"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-0.5">
                {["All", "subscriber", "subscriber_blocked"].map((status) => (
                  <button
                    type="button"
                    key={status}
                    onClick={() => {
                      setStatusFilter(status);
                      setPage(1);
                    }}
                    className={`rounded-[4px] px-2.5 py-1 text-[12px] font-medium capitalize transition-colors ${
                      statusFilter === status
                        ? "border border-[#E4E7E5] bg-[#FFFFFF] text-[#17211F]"
                        : "border border-transparent text-[#5C6865] hover:text-[#17211F]"
                    }`}
                  >
                    {status.replace("_", " ")}
                  </button>
                ))}
              </div>

              <div className="relative w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#76827F]" />
                <Input
                  type="text"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search email..."
                  className="pl-9"
                />
              </div>
            </div>
          }
          bodyClassName="p-0"
        >
          <DataTable
            columns={columns}
            rows={subscribers}
            loading={loading}
            error={error}
            onRetry={fetchSubscribers}
            stickyFirst
            stickyLast
            className="border-0 rounded-none"
            pagination={{
              page: pagination?.page || page,
              totalPages: pagination?.totalPages || 1,
              total: pagination?.total || 0,
              limit: pagination?.limit || 20,
              itemLabel: "subscribers",
              onPageChange: setPage,
            }}
            emptyProps={{
              icon: Mail,
              title: "No subscribers found",
              description: "No subscribers match the current search or status filter.",
              action: (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => setAddOpen(true)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add subscriber
                </Button>
              ),
            }}
          />
        </Panel>

        {addOpen ? (
          <AddSubscriberModal
            email={email}
            onEmailChange={setEmail}
            onClose={() => setAddOpen(false)}
            onSubmit={handleAdd}
            saving={saving}
          />
        ) : null}

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="Delete subscriber"
          description={`Remove "${deleteTarget?.email}" from the newsletter list?`}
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