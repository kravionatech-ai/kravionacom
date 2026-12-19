"use client";

import React, { useState } from "react";
import {
  X,
  Plus,
  Calendar,
  Edit2,
  Trash2,
  ExternalLink,
} from "lucide-react";
import { toast } from "react-toastify";
import StatusBadge, { PriorityBadge, TypeBadge } from "./StatusBadge";
import { apiRequest } from "@/components/admin/api";
import { Button, EmptyState, Select } from "@/components/admin/ui";

const STATUS_LIST = [
  "Planned",
  "In Progress",
  "Done",
  "Published",
  "Indexed",
  "Needs Update",
];

export default function DayDetailPanel({
  isOpen,
  onClose,
  selectedDate,
  dayData,
  onItemUpdated,
  onAddNewClick,
  onEditClick,
  onDeleteClick,
  currentUserRole,
}) {
  const [updatingId, setUpdatingId] = useState(null);

  if (!isOpen || !selectedDate) return null;

  const tasks = dayData?.tasks || [];
  const totalTasks = dayData?.totalTasks || tasks.length;
  const completedTasks =
    dayData?.completedTasks ||
    tasks.filter((t) => ["Done", "Published", "Indexed"].includes(t.status))
      .length;
  const percentage =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const formattedDate = new Date(selectedDate).toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      setUpdatingId(taskId);
      const res = await apiRequest(`/planner/items/${taskId}`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });
      toast.success(`Status updated to ${newStatus}`);
      if (onItemUpdated) {
        onItemUpdated(res.item || res);
      }
    } catch (err) {
      toast.error(err.message || "Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  };

  const isSuperAdmin = currentUserRole === "admin";

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#17211F]/35"
      role="dialog"
      aria-modal="true"
      aria-label="Daily schedule drawer"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-[#E4E7E5] bg-[#FFFFFF]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-[#E4E7E5] bg-[#FFFFFF] px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-medium uppercase tracking-wider text-[#5C6865]">
                Daily schedule
              </div>
              <h3 className="mt-0.5 truncate text-[16px] font-semibold text-[#17211F]">
                {formattedDate}
              </h3>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              aria-label="Close daily schedule"
              className="h-8 w-8 p-0 shrink-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="mt-3 rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] px-3 py-2.5">
            <div className="mb-1.5 flex items-center justify-between text-[12px]">
              <span className="font-medium text-[#5C6865]">Daily completion</span>
              <span className="font-semibold text-[#17211F] tabular-nums">
                {completedTasks}/{totalTasks} done ({percentage}%)
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-[4px] bg-[#E4E7E5]">
              <div
                className="h-full rounded-[4px] bg-[#0F5E63] transition-all duration-300"
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-b border-[#E4E7E5] bg-[#F7F8F7] px-5 py-2.5">
          <span className="text-[12px] font-medium text-[#5C6865] tabular-nums">
            Planned items ({tasks.length})
          </span>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => onAddNewClick(selectedDate)}
          >
            <Plus className="h-3.5 w-3.5" />
            Add content
          </Button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {tasks.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="No content planned for this date"
              description="Schedule a blog post, SEO fix, or keyword task for this date."
              action={
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => onAddNewClick(selectedDate)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add content
                </Button>
              }
            />
          ) : (
            tasks.map((item) => (
              <div
                key={item._id}
                className="space-y-3 rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF] p-3.5 transition-colors hover:border-[#CFD5D2]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <TypeBadge type={item.type} />
                    <PriorityBadge priority={item.priority} />
                    {item.isOutdated ? (
                      <StatusBadge status="Needs Update" />
                    ) : null}
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => onEditClick(item)}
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
                        onClick={() => onDeleteClick(item._id, item.title)}
                        title="Delete task"
                        aria-label={`Delete ${item.title}`}
                        className="h-7 w-7 p-0 text-[#B91C1C] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    ) : null}
                  </div>
                </div>

                <div>
                  <h4 className="text-[13px] font-semibold leading-snug text-[#17211F]">
                    {item.title}
                  </h4>
                  {item.keyword ? (
                    <p className="mt-1 font-mono text-[11px] text-[#5C6865]">
                      kw: {item.keyword}
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[#E4E7E5] pt-2.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] border border-[#E4E7E5] bg-[#F2F4F3] text-[11px] font-semibold text-[#17211F]">
                      {item.assignedTo?.name
                        ? item.assignedTo.name[0].toUpperCase()
                        : "U"}
                    </div>
                    <span className="truncate text-[12px] text-[#5C6865]">
                      {item.assignedTo?.name || "Unassigned"}
                    </span>
                  </div>

                  <Select
                    disabled={updatingId === item._id}
                    value={item.status}
                    onChange={(e) => handleStatusChange(item._id, e.target.value)}
                    className="h-7 w-auto min-w-[120px] py-0 text-[12px]"
                  >
                    {STATUS_LIST.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Select>
                </div>

                {item.targetUrl ? (
                  <div className="pt-0.5">
                    <a
                      href={item.targetUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F5E63] hover:underline"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Target URL
                    </a>
                  </div>
                ) : null}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}