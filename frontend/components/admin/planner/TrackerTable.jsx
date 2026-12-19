"use client";

import React, { useCallback, useMemo, useState } from "react";
import {
  Download,
  Search,
  ExternalLink,
  Edit2,
  Trash2,
  AlertTriangle,
  TableProperties,
} from "lucide-react";
import { toast } from "react-toastify";
import StatusBadge, { PriorityBadge, TypeBadge } from "./StatusBadge";
import { apiRequest } from "@/components/admin/api";
import { Button, DataTable, Input, Select } from "@/components/admin/ui";

const STATUS_LIST = [
  "Planned",
  "In Progress",
  "Done",
  "Published",
  "Indexed",
  "Needs Update",
];

export default function TrackerTable({
  items = [],
  loading = false,
  error = "",
  onRetry,
  teamUsers = [],
  filters = {},
  onFilterChange,
  onEditClick,
  onDeleteClick,
  onItemUpdated,
  currentUserRole,
}) {
  const [updatingId, setUpdatingId] = useState(null);

  const handleStatusChange = useCallback(async (itemId, newStatus) => {
    try {
      setUpdatingId(itemId);
      const res = await apiRequest(`/planner/items/${itemId}`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });
      toast.success(`Status updated to ${newStatus}`);
      if (onItemUpdated) onItemUpdated(res.item || res);
    } catch (err) {
      toast.error(err.message || "Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  }, [onItemUpdated]);

  const handleToggleNeedsUpdate = useCallback(async (item) => {
    try {
      setUpdatingId(item._id);
      const nextStatus =
        item.status === "Needs Update" ? "Planned" : "Needs Update";
      const nextOutdated = !item.isOutdated;
      const res = await apiRequest(`/planner/items/${item._id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: nextStatus,
          isOutdated: nextOutdated,
        }),
      });
      toast.success(
        nextOutdated ? "Flagged as Needs Update" : "Cleared Needs Update flag"
      );
      if (onItemUpdated) onItemUpdated(res.item || res);
    } catch (err) {
      toast.error(err.message || "Failed to flag needs update");
    } finally {
      setUpdatingId(null);
    }
  }, [onItemUpdated]);

  const handleExportCSV = () => {
    if (!items || items.length === 0) {
      toast.info("No data available to export");
      return;
    }

    const headers = [
      "Title",
      "Keyword",
      "Type",
      "Planned Date",
      "Status",
      "Priority",
      "Assigned To",
      "Target URL",
      "Needs Update",
      "Notes",
    ];

    const rows = items.map((i) => [
      `"${(i.title || "").replace(/"/g, '""')}"`,
      `"${(i.keyword || "").replace(/"/g, '""')}"`,
      i.type || "",
      i.plannedDate ? new Date(i.plannedDate).toISOString().split("T")[0] : "",
      i.status || "",
      i.priority || "",
      `"${(i.assignedTo?.name || "").replace(/"/g, '""')}"`,
      `"${(i.targetUrl || "").replace(/"/g, '""')}"`,
      i.isOutdated ? "Yes" : "No",
      `"${(i.notes || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `content-planner-tracker-${new Date().toISOString().split("T")[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const isSuperAdmin = currentUserRole === "admin";

  const columns = useMemo(
    () => [
      {
        key: "title",
        header: "Title & target",
        cellClassName: "min-w-[260px] max-w-[340px]",
        render: (item) => (
          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <PriorityBadge priority={item.priority} />
              <span className="truncate font-semibold text-[#17211F]">
                {item.title}
              </span>
            </div>
            {item.targetUrl ? (
              <a
                href={item.targetUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex max-w-full items-center gap-1 truncate text-[11px] font-medium text-[#0F5E63] hover:underline"
              >
                <ExternalLink className="h-3 w-3 shrink-0" />
                <span className="truncate">{item.targetUrl}</span>
              </a>
            ) : null}
          </div>
        ),
      },
      {
        key: "keyword",
        header: "Keyword",
        cellClassName: "font-mono text-[12px] text-[#5C6865] whitespace-nowrap",
        render: (item) => item.keyword || "—",
      },
      {
        key: "type",
        header: "Type",
        render: (item) => <TypeBadge type={item.type} />,
      },
      {
        key: "plannedDate",
        header: "Planned date",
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
            <div className="flex items-center gap-2 whitespace-nowrap">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] border border-[#E4E7E5] bg-[#F2F4F3] text-[11px] font-semibold text-[#17211F]">
                {item.assignedTo.name
                  ? item.assignedTo.name[0].toUpperCase()
                  : "U"}
              </div>
              <span className="max-w-[120px] truncate text-[12px] text-[#17211F]">
                {item.assignedTo.name || item.assignedTo.username}
              </span>
            </div>
          ) : (
            <span className="text-[12px] text-[#76827F]">Unassigned</span>
          ),
      },
      {
        key: "status",
        header: "Status",
        render: (item) => {
          const isPublishedNotIndexed = item.status === "Published";
          return (
            <div className="flex flex-col items-start gap-1">
              <StatusBadge status={item.status} />
              {isPublishedNotIndexed ? (
                <span className="text-[11px] font-medium text-[#9A5209]">
                  Needs GSC check
                </span>
              ) : null}
              {item.isOutdated ? (
                <span className="text-[11px] font-medium text-[#B91C1C]">
                  Outdated (&gt;90d)
                </span>
              ) : null}
            </div>
          );
        },
      },
      {
        key: "progress",
        header: "% Done",
        headerClassName: "text-center",
        cellClassName: "text-center",
        render: (item) => {
          const isDone = ["Done", "Published", "Indexed"].includes(item.status);
          const percent = isDone ? 100 : item.status === "In Progress" ? 50 : 0;
          return (
            <div className="mx-auto w-16">
              <div className="mb-0.5 text-[11px] font-semibold text-[#17211F] tabular-nums">
                {percent}%
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-[4px] bg-[#E4E7E5]">
                <div
                  className={`h-full rounded-[4px] ${
                    percent === 100
                      ? "bg-[#156E3F]"
                      : percent === 50
                      ? "bg-[#9A5209]"
                      : "bg-[#76827F]"
                  }`}
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          );
        },
      },
      {
        key: "actions",
        header: "Actions",
        headerClassName: "text-right",
        cellClassName: "text-right whitespace-nowrap",
        render: (item) => (
          <div className="inline-flex items-center gap-1.5">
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

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleToggleNeedsUpdate(item)}
              title={
                item.isOutdated ? "Clear outdated flag" : "Mark as Needs Update"
              }
              aria-label={
                item.isOutdated ? "Clear outdated flag" : "Mark as Needs Update"
              }
              className={`h-7 w-7 p-0 ${
                item.isOutdated
                  ? "bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]"
                  : ""
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onEditClick(item)}
              title="Edit item"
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
                onClick={() => onDeleteClick(item._id, item.title)}
                title="Delete item"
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
    [handleStatusChange, handleToggleNeedsUpdate, isSuperAdmin, onDeleteClick, onEditClick, updatingId]
  );

  return (
    <div className="space-y-4">
      <div className="rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF] p-3">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#76827F]" />
            <Input
              type="text"
              placeholder="Search title, keyword, or notes..."
              value={filters.search || ""}
              onChange={(e) =>
                onFilterChange({ ...filters, search: e.target.value })
              }
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={filters.status || ""}
              onChange={(e) =>
                onFilterChange({ ...filters, status: e.target.value })
              }
              className="w-auto min-w-[136px]"
            >
              <option value="">All statuses</option>
              {STATUS_LIST.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>

            <Select
              value={filters.type || ""}
              onChange={(e) =>
                onFilterChange({ ...filters, type: e.target.value })
              }
              className="w-auto min-w-[130px]"
            >
              <option value="">All types</option>
              <option value="Blog">Blog</option>
              <option value="News">News</option>
              <option value="SEO Fix">SEO Fix</option>
              <option value="Keyword Research">Keyword Research</option>
              <option value="Social">Social</option>
            </Select>

            <Select
              value={filters.assignedTo || ""}
              onChange={(e) =>
                onFilterChange({ ...filters, assignedTo: e.target.value })
              }
              className="w-auto min-w-[136px]"
            >
              <option value="">All assignees</option>
              {teamUsers.map((u) => (
                <option key={u._id || u.id} value={u._id || u.id}>
                  {u.name || u.username}
                </option>
              ))}
            </Select>

            <Button
              type="button"
              variant={filters.isOutdated ? "danger" : "secondary"}
              size="md"
              onClick={() =>
                onFilterChange({
                  ...filters,
                  isOutdated: filters.isOutdated ? "" : "true",
                })
              }
            >
              Needs update only
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={handleExportCSV}
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
          </div>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={items}
        loading={loading}
        error={error}
        onRetry={onRetry}
        stickyFirst
        stickyLast
        emptyProps={{
          icon: TableProperties,
          title: "No content items found",
          description: "No content items match the selected filters.",
        }}
      />
    </div>
  );
}