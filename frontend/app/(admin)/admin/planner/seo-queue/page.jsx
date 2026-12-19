"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Wrench,
  Plus,
  Search,
  ExternalLink,
  Edit2,
  Trash2,
} from "lucide-react";
import { toast } from "react-toastify";
import Frame from "@/components/admin/Frame/Frame";
import PlannerNav from "@/components/admin/planner/PlannerNav";
import StatusBadge, { PriorityBadge } from "@/components/admin/planner/StatusBadge";
import ContentPlanForm from "@/components/admin/planner/ContentPlanForm";
import { apiRequest } from "@/components/admin/api";
import {
  Button,
  ConfirmDialog,
  DataTable,
  Input,
  PageHeader,
  Select,
} from "@/components/admin/ui";

const STATUS_LIST = [
  "Planned",
  "In Progress",
  "Done",
  "Published",
  "Indexed",
  "Needs Update",
];

export default function SeoQueuePage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [teamUsers, setTeamUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await apiRequest("/users");
      if (res?.data || res?.users) {
        setTeamUsers(res.data || res.users || []);
      }
    } catch {
      // Optional user list fallback
    }
  }, []);

  const fetchMe = useCallback(async () => {
    try {
      const res = await apiRequest("/me");
      if (res?.user || res?.data) {
        setCurrentUser(res.user || res.data);
      }
    } catch {
      // Optional session fallback
    }
  }, []);

  const fetchSeoItems = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await apiRequest("/planner/items?type=SEO%20Fix&limit=200");
      if (res?.items) {
        setItems(res.items);
      }
    } catch (err) {
      setError(err.message || "Failed to fetch SEO queue.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      fetchUsers();
      fetchMe();
    }, 0);
    return () => window.clearTimeout(id);
  }, [fetchUsers, fetchMe]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      fetchSeoItems();
    }, 0);
    return () => window.clearTimeout(id);
  }, [fetchSeoItems]);

  const handleStatusChange = useCallback(async (itemId, newStatus) => {
    try {
      setUpdatingId(itemId);
      await apiRequest(`/planner/items/${itemId}`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });
      toast.success(`Status updated to ${newStatus}`);
      fetchSeoItems();
    } catch (err) {
      toast.error(err.message || "Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  }, [fetchSeoItems]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await apiRequest(`/planner/items/${deleteTarget._id}`, {
        method: "DELETE",
      });
      toast.success("SEO task deleted");
      setDeleteTarget(null);
      fetchSeoItems();
    } catch (err) {
      toast.error(err.message || "Failed to delete SEO task");
    } finally {
      setDeleting(false);
    }
  };

  const handleAddNew = () => {
    setEditingItem({
      title: "",
      type: "SEO Fix",
      status: "Planned",
      priority: "High",
      plannedDate: new Date().toISOString().split("T")[0],
      notes: "Fix broken internal link, update canonical, or add schema markup",
    });
    setFormOpen(true);
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setFormOpen(true);
  };

  const filteredItems = useMemo(
    () =>
      items.filter((i) => {
        const matchSearch =
          !search ||
          i.title?.toLowerCase().includes(search.toLowerCase()) ||
          i.notes?.toLowerCase().includes(search.toLowerCase()) ||
          i.targetUrl?.toLowerCase().includes(search.toLowerCase());
        const matchStatus = !statusFilter || i.status === statusFilter;
        return matchSearch && matchStatus;
      }),
    [items, search, statusFilter]
  );

  const totalFixed = items.filter((i) =>
    ["Done", "Indexed", "Published"].includes(i.status)
  ).length;

  const isSuperAdmin = currentUser?.role === "admin";

  const columns = useMemo(
    () => [
      {
        key: "title",
        header: "Technical issue / task",
        cellClassName: "min-w-[260px] max-w-[360px]",
        render: (item) => (
          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <PriorityBadge priority={item.priority} />
              <span className="truncate font-semibold text-[#17211F]">
                {item.title}
              </span>
            </div>
            {item.notes ? (
              <p className="line-clamp-1 text-[11px] text-[#5C6865]">
                {item.notes}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        key: "targetUrl",
        header: "Affected URL",
        cellClassName: "max-w-[240px]",
        render: (item) =>
          item.targetUrl ? (
            <a
              href={item.targetUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex max-w-full items-center gap-1 text-[12px] font-medium text-[#0F5E63] hover:underline"
            >
              <ExternalLink className="h-3 w-3 shrink-0" />
              <span className="truncate">{item.targetUrl}</span>
            </a>
          ) : (
            <span className="text-[#76827F]">—</span>
          ),
      },
      {
        key: "plannedDate",
        header: "Scheduled date",
        cellClassName: "whitespace-nowrap text-[12px] text-[#5C6865] tabular-nums",
        render: (item) =>
          item.plannedDate
            ? new Date(item.plannedDate).toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })
            : "—",
      },
      {
        key: "assignedTo",
        header: "Assignee",
        render: (item) =>
          item.assignedTo ? (
            <span className="text-[12px] font-medium text-[#17211F]">
              {item.assignedTo.name || item.assignedTo.username}
            </span>
          ) : (
            <span className="text-[12px] text-[#76827F]">Unassigned</span>
          ),
      },
      {
        key: "status",
        header: "Status",
        render: (item) => (
          <div className="flex items-center gap-2">
            <StatusBadge status={item.status} />
            <Select
              disabled={updatingId === item._id}
              value={item.status}
              onChange={(e) => handleStatusChange(item._id, e.target.value)}
              aria-label={`Change status for ${item.title}`}
              className="h-7 w-auto min-w-[112px] py-0 text-[12px]"
            >
              {STATUS_LIST.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </div>
        ),
      },
      {
        key: "actions",
        header: "Actions",
        headerClassName: "text-right",
        cellClassName: "text-right whitespace-nowrap",
        render: (item) => (
          <div className="inline-flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleEdit(item)}
              title="Edit task"
              aria-label={`Edit ${item.title}`}
              className="h-7 w-7 p-0"
            >
              <Edit2 className="h-3.5 w-3.5" />
            </Button>
            {isSuperAdmin ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setDeleteTarget(item)}
                title="Delete task"
                aria-label={`Delete ${item.title}`}
                className="h-7 w-7 p-0 text-[#B91C1C] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            ) : null}
          </div>
        ),
      },
    ],
    [handleStatusChange, isSuperAdmin, updatingId]
  );

  return (
    <Frame>
      <PageHeader
        title="Technical SEO Fix Queue"
        description="Track broken links, missing metadata, canonical tags, and schema fixes."
        meta={`${items.length} queued`}
        actions={
          <Button type="button" variant="primary" size="md" onClick={handleAddNew}>
            <Plus className="h-4 w-4" />
            Add SEO fix
          </Button>
        }
        toolbar={<PlannerNav />}
      />

      <div className="mx-auto max-w-[1440px] space-y-5 p-4 sm:p-6">
        <div className="overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
          <div className="grid grid-cols-1 divide-y divide-[#E4E7E5] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="px-4 py-3.5">
              <div className="text-[11px] font-medium text-[#5C6865]">
                Total fixes queued
              </div>
              <div className="mt-1 text-[22px] font-semibold text-[#17211F] tabular-nums">
                {items.length}
              </div>
              <div className="mt-0.5 text-[11px] text-[#76827F]">
                All technical audit tasks
              </div>
            </div>

            <div className="px-4 py-3.5">
              <div className="text-[11px] font-medium text-[#5C6865]">
                Resolved &amp; verified
              </div>
              <div className="mt-1 text-[22px] font-semibold text-[#156E3F] tabular-nums">
                {totalFixed}
              </div>
              <div className="mt-0.5 text-[11px] text-[#76827F]">
                Done, published, or indexed
              </div>
            </div>

            <div className="px-4 py-3.5">
              <div className="text-[11px] font-medium text-[#5C6865]">
                Pending resolution
              </div>
              <div className="mt-1 text-[22px] font-semibold text-[#9A5209] tabular-nums">
                {items.length - totalFixed}
              </div>
              <div className="mt-0.5 text-[11px] text-[#76827F]">
                Planned or in progress
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF] p-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#76827F]" />
            <Input
              type="text"
              placeholder="Search SEO task, URL, or notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-auto min-w-[140px]"
          >
            <option value="">All statuses</option>
            {STATUS_LIST.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </div>

        <DataTable
          columns={columns}
          rows={filteredItems}
          loading={loading}
          error={error}
          onRetry={fetchSeoItems}
          stickyFirst
          stickyLast
          emptyProps={{
            icon: Wrench,
            title: "No technical SEO tasks",
            description: "No technical SEO tasks match the current filter.",
            action: (
              <Button type="button" variant="primary" size="sm" onClick={handleAddNew}>
                <Plus className="h-3.5 w-3.5" />
                Add SEO fix
              </Button>
            ),
          }}
        />

        <ContentPlanForm
          isOpen={formOpen}
          onClose={() => setFormOpen(false)}
          initialData={editingItem}
          onSaved={fetchSeoItems}
          teamUsers={teamUsers}
        />

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="Delete SEO task"
          description={`Are you sure you want to delete "${deleteTarget?.title || "this SEO task"}"? This action cannot be undone.`}
          confirmLabel="Delete"
          variant="danger"
          loading={deleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    </Frame>
  );
}