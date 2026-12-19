"use client";

import React from "react";

export default function PlannerStats({ stats, monthName, year }) {
  const percentage = stats?.monthlyCompletionPercentage ?? 0;
  const totalMonthTasks = stats?.totalMonthTasks ?? 0;
  const completedMonthTasks = stats?.completedMonthTasks ?? 0;
  const needsUpdate = stats?.needsUpdateCount ?? 0;
  const publishedNotIndexed = stats?.publishedNotIndexedCount ?? 0;
  const inProgress = stats?.statusCounts?.["In Progress"] ?? 0;
  const planned = stats?.statusCounts?.["Planned"] ?? 0;

  const cells = [
    {
      label: `${monthName} ${year} Completion`,
      value: `${percentage}%`,
      sub: `${completedMonthTasks} of ${totalMonthTasks} done / indexed`,
      tone: "text-[#0F5E63]",
      progress: percentage,
    },
    {
      label: "Planned",
      value: planned,
      sub: "Not yet started",
      tone: "text-[#17211F]",
    },
    {
      label: "In Progress",
      value: inProgress,
      sub: "Active drafts",
      tone: "text-[#9A5209]",
    },
    {
      label: "Completed",
      value: completedMonthTasks,
      sub: "Done, published, indexed",
      tone: "text-[#156E3F]",
    },
    {
      label: "Not Indexed",
      value: publishedNotIndexed,
      sub: "Needs GSC check",
      tone: "text-[#0F5E63]",
    },
    {
      label: "Needs Update",
      value: needsUpdate,
      sub: ">90d decay or flagged",
      tone: needsUpdate > 0 ? "text-[#B91C1C]" : "text-[#17211F]",
    },
  ];

  return (
    <div className="overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-[#E4E7E5]">
        {cells.map((cell) => (
          <div key={cell.label} className="px-4 py-3.5">
            <div className="text-[11px] font-medium text-[#5C6865] truncate">
              {cell.label}
            </div>
            <div
              className={`mt-1 text-[22px] font-semibold leading-tight tabular-nums ${cell.tone}`}
            >
              {cell.value}
            </div>
            {typeof cell.progress === "number" ? (
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-[4px] bg-[#E4E7E5]">
                <div
                  className="h-full rounded-[4px] bg-[#0F5E63] transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.max(0, cell.progress))}%`,
                  }}
                />
              </div>
            ) : null}
            <div className="mt-1 text-[11px] text-[#76827F] truncate tabular-nums">
              {cell.sub}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}