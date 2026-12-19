"use client";

import React from "react";
import { StatusBadge as UiStatusBadge } from "@/components/admin/ui";

const PLANNER_STATUS_VARIANT = {
  Planned: "neutral",
  "In Progress": "warning",
  Done: "info",
  Published: "info",
  Indexed: "success",
  "Needs Update": "danger",
  Researched: "info",
  Assigned: "neutral",
  "In Content Plan": "info",
  Ranking: "success",
};

const PLANNER_STATUS_LABEL = {
  "In Content Plan": "In Plan",
};

const PRIORITY_STYLES = {
  High: "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]",
  Medium: "border-[#FDE68A] bg-[#FFFBEB] text-[#9A5209]",
  Low: "border-[#E4E7E5] bg-[#F2F4F3] text-[#5C6865]",
};

const PRIORITY_DOTS = {
  High: "bg-[#B91C1C]",
  Medium: "bg-[#9A5209]",
  Low: "bg-[#76827F]",
};

export default function StatusBadge({ status }) {
  const variant = PLANNER_STATUS_VARIANT[status] || "neutral";
  const label = PLANNER_STATUS_LABEL[status] || status || "Unknown";
  return <UiStatusBadge variant={variant} label={label} dot />;
}

export function PriorityBadge({ priority = "Medium" }) {
  const cls = PRIORITY_STYLES[priority] || PRIORITY_STYLES.Medium;
  const dot = PRIORITY_DOTS[priority] || PRIORITY_DOTS.Medium;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      <span>{priority}</span>
    </span>
  );
}

export function TypeBadge({ type = "Blog" }) {
  return (
    <span className="inline-flex items-center rounded-[6px] border border-[#E4E7E5] bg-[#F2F4F3] px-2 py-0.5 text-[11px] font-medium text-[#17211F] whitespace-nowrap">
      {type}
    </span>
  );
}