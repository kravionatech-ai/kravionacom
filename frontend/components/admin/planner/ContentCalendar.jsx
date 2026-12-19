"use client";

import React, { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import PlannerStats from "./PlannerStats";
import { Button } from "@/components/admin/ui";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function ContentCalendar({
  month,
  year,
  onMonthChange,
  calendarData = {},
  stats = {},
  onDateClick,
  onNewTaskClick,
}) {
  const [viewMode, setViewMode] = useState("month");
  const [selectedWeekStart, setSelectedWeekStart] = useState(null);

  const handlePrev = () => {
    if (viewMode === "month") {
      if (month === 1) {
        onMonthChange(12, year - 1);
      } else {
        onMonthChange(month - 1, year);
      }
    } else {
      const current = selectedWeekStart || new Date(year, month - 1, 1);
      const prev = new Date(current);
      prev.setDate(prev.getDate() - 7);
      setSelectedWeekStart(prev);
      onMonthChange(prev.getMonth() + 1, prev.getFullYear());
    }
  };

  const handleNext = () => {
    if (viewMode === "month") {
      if (month === 12) {
        onMonthChange(1, year + 1);
      } else {
        onMonthChange(month + 1, year);
      }
    } else {
      const current = selectedWeekStart || new Date(year, month - 1, 1);
      const next = new Date(current);
      next.setDate(next.getDate() + 7);
      setSelectedWeekStart(next);
      onMonthChange(next.getMonth() + 1, next.getFullYear());
    }
  };

  const handleToday = () => {
    const today = new Date();
    onMonthChange(today.getMonth() + 1, today.getFullYear());
    setSelectedWeekStart(today);
  };

  const monthDays = useMemo(() => {
    const firstDay = new Date(year, month - 1, 1);
    const lastDay = new Date(year, month, 0);
    const startDayOfWeek = firstDay.getDay();
    const daysInMonth = lastDay.getDate();
    const cells = [];

    const prevMonthLastDay = new Date(year, month - 1, 0).getDate();
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const d = prevMonthLastDay - i;
      const prevDate = new Date(year, month - 2, d);
      cells.push({
        date: prevDate,
        dateKey: prevDate.toISOString().split("T")[0],
        dayNumber: d,
        isCurrentMonth: false,
      });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const currDate = new Date(year, month - 1, d);
      cells.push({
        date: currDate,
        dateKey: currDate.toISOString().split("T")[0],
        dayNumber: d,
        isCurrentMonth: true,
      });
    }

    const remaining = 42 - cells.length;
    for (let d = 1; d <= remaining; d++) {
      const nextDate = new Date(year, month, d);
      cells.push({
        date: nextDate,
        dateKey: nextDate.toISOString().split("T")[0],
        dayNumber: d,
        isCurrentMonth: false,
      });
    }

    return cells;
  }, [month, year]);

  const weekDays = useMemo(() => {
    const start = selectedWeekStart
      ? new Date(selectedWeekStart)
      : new Date(year, month - 1, 1);
    const sun = new Date(start);
    sun.setDate(start.getDate() - sun.getDay());

    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(sun);
      d.setDate(sun.getDate() + i);
      days.push({
        date: d,
        dateKey: d.toISOString().split("T")[0],
        dayNumber: d.getDate(),
        isCurrentMonth: d.getMonth() === month - 1,
      });
    }
    return days;
  }, [selectedWeekStart, month, year]);

  const monthName = new Date(year, month - 1, 1).toLocaleDateString("en-US", {
    month: "long",
  });

  const todayKey = new Date().toISOString().split("T")[0];
  const displayedCells = viewMode === "month" ? monthDays : weekDays;

  return (
    <div className="space-y-4">
      <PlannerStats stats={stats} monthName={monthName} year={year} />

      <div className="flex flex-col justify-between gap-3 rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF] px-4 py-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="inline-flex items-center rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-0.5">
            <button
              type="button"
              onClick={handlePrev}
              className="rounded-[4px] p-1.5 text-[#5C6865] transition-colors hover:bg-[#FFFFFF] hover:text-[#17211F]"
              title="Previous"
              aria-label="Previous period"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleToday}
              className="px-2.5 py-1 text-[12px] font-medium text-[#17211F] transition-colors hover:text-[#0F5E63]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="rounded-[4px] p-1.5 text-[#5C6865] transition-colors hover:bg-[#FFFFFF] hover:text-[#17211F]"
              title="Next"
              aria-label="Next period"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <h2 className="text-[16px] font-semibold text-[#17211F]">
            {monthName} {year}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-0.5 text-[12px] font-medium">
            <button
              type="button"
              onClick={() => setViewMode("month")}
              className={`rounded-[4px] px-2.5 py-1 transition-colors ${
                viewMode === "month"
                  ? "bg-[#FFFFFF] text-[#17211F] border border-[#E4E7E5]"
                  : "text-[#5C6865] hover:text-[#17211F] border border-transparent"
              }`}
            >
              Month
            </button>
            <button
              type="button"
              onClick={() => setViewMode("week")}
              className={`rounded-[4px] px-2.5 py-1 transition-colors ${
                viewMode === "week"
                  ? "bg-[#FFFFFF] text-[#17211F] border border-[#E4E7E5]"
                  : "text-[#5C6865] hover:text-[#17211F] border border-transparent"
              }`}
            >
              Week
            </button>
          </div>

          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => onNewTaskClick(todayKey)}
          >
            <Plus className="h-3.5 w-3.5" />
            Add task
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
        <div className="overflow-x-auto">
          <div className="min-w-[680px]">
            <div className="grid grid-cols-7 border-b border-[#E4E7E5] bg-[#F7F8F7] py-2 text-center">
              {WEEKDAYS.map((day, idx) => (
                <span
                  key={day}
                  className={`text-[11px] font-semibold uppercase tracking-wider ${
                    idx === 0 || idx === 6 ? "text-[#76827F]" : "text-[#5C6865]"
                  }`}
                >
                  {day}
                </span>
              ))}
            </div>

            <div
              className={`grid grid-cols-7 divide-x divide-y divide-[#E4E7E5] ${
                viewMode === "week" ? "min-h-[380px]" : "min-h-[600px]"
              }`}
            >
              {displayedCells.map((cell) => {
                const dayData = calendarData[cell.dateKey] || {
                  tasks: [],
                  totalTasks: 0,
                  completedTasks: 0,
                  completionPercentage: 0,
                };

                const isToday = cell.dateKey === todayKey;
                const hasTasks = dayData.tasks && dayData.tasks.length > 0;

                return (
                  <div
                    key={cell.dateKey}
                    onClick={() => onDateClick(cell.dateKey, dayData)}
                    className={`group relative flex cursor-pointer select-none flex-col justify-between p-2 transition-colors ${
                      !cell.isCurrentMonth
                        ? "bg-[#F7F8F7] text-[#76827F]"
                        : "bg-[#FFFFFF] hover:bg-[#F7F8F7]"
                    } ${isToday ? "ring-2 ring-inset ring-[#0F5E63]" : ""}`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-[6px] text-[12px] font-semibold tabular-nums ${
                          isToday
                            ? "bg-[#0F5E63] text-[#FFFFFF]"
                            : cell.isCurrentMonth
                            ? "text-[#17211F]"
                            : "text-[#76827F]"
                        }`}
                      >
                        {cell.dayNumber}
                      </span>

                      {hasTasks ? (
                        <span
                          className={`rounded-[6px] border px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                            dayData.completionPercentage === 100
                              ? "border-[#BBF7D0] bg-[#ECFDF3] text-[#156E3F]"
                              : "border-[#E4E7E5] bg-[#F2F4F3] text-[#17211F]"
                          }`}
                        >
                          {dayData.completedTasks}/{dayData.totalTasks}
                        </span>
                      ) : null}
                    </div>

                    <div className="my-2 space-y-1 overflow-hidden">
                      {hasTasks ? (
                        dayData.tasks.slice(0, 3).map((task) => {
                          let dotColor = "bg-[#76827F]";
                          if (task.status === "In Progress")
                            dotColor = "bg-[#9A5209]";
                          else if (task.status === "Done")
                            dotColor = "bg-[#0F5E63]";
                          else if (task.status === "Published")
                            dotColor = "bg-[#0F5E63]";
                          else if (task.status === "Indexed")
                            dotColor = "bg-[#156E3F]";
                          else if (task.status === "Needs Update")
                            dotColor = "bg-[#B91C1C]";

                          return (
                            <div
                              key={task._id}
                              className="flex items-center gap-1.5 truncate rounded-[4px] border border-[#E4E7E5] bg-[#F7F8F7] px-1.5 py-0.5 text-[11px]"
                            >
                              <span
                                className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotColor}`}
                              />
                              <span className="truncate font-medium text-[#17211F]">
                                {task.title}
                              </span>
                            </div>
                          );
                        })
                      ) : (
                        <div className="h-5" />
                      )}

                      {hasTasks && dayData.tasks.length > 3 ? (
                        <div className="pl-1 text-[10px] font-medium text-[#5C6865] tabular-nums">
                          +{dayData.tasks.length - 3} more
                        </div>
                      ) : null}
                    </div>

                    <div className="flex items-center justify-between border-t border-[#E4E7E5] pt-1 opacity-0 transition-opacity group-hover:opacity-100">
                      <span className="text-[10px] text-[#5C6865]">View</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onNewTaskClick(cell.dateKey);
                        }}
                        className="rounded-[4px] p-0.5 text-[#5C6865] transition-colors hover:bg-[#EBF4F4] hover:text-[#0F5E63]"
                        title="Add task on this date"
                        aria-label={`Add task on ${cell.dateKey}`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}