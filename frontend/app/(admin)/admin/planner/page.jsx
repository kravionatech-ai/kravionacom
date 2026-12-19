"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Plus } from "lucide-react";
import { toast } from "react-toastify";
import Frame from "@/components/admin/Frame/Frame";
import PlannerNav from "@/components/admin/planner/PlannerNav";
import ContentCalendar from "@/components/admin/planner/ContentCalendar";
import DayDetailPanel from "@/components/admin/planner/DayDetailPanel";
import ContentPlanForm from "@/components/admin/planner/ContentPlanForm";
import { apiRequest } from "@/components/admin/api";
import {
  Button,
  ConfirmDialog,
  ErrorState,
  MetricStripSkeleton,
  PageHeader,
  SkeletonBlock,
} from "@/components/admin/ui";

export default function PlannerPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const [calendarData, setCalendarData] = useState({});
  const [stats, setStats] = useState({});
  const [teamUsers, setTeamUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedDate, setSelectedDate] = useState(null);
  const [dayPanelOpen, setDayPanelOpen] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formDefaultDate, setFormDefaultDate] = useState(null);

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

  const fetchCalendar = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [calRes, statsRes] = await Promise.all([
        apiRequest(`/planner/items/calendar?month=${month}&year=${year}`),
        apiRequest(`/planner/items/stats?month=${month}&year=${year}`),
      ]);

      if (calRes?.data?.calendarDays) {
        setCalendarData(calRes.data.calendarDays);
      }
      if (statsRes?.stats) {
        setStats(statsRes.stats);
      }
    } catch (err) {
      setError(err.message || "Failed to load editorial calendar.");
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      fetchUsers();
      fetchMe();
    }, 0);
    return () => window.clearTimeout(id);
  }, [fetchUsers, fetchMe]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      fetchCalendar();
    }, 0);
    return () => window.clearTimeout(id);
  }, [fetchCalendar]);

  const handleMonthChange = (newMonth, newYear) => {
    setMonth(newMonth);
    setYear(newYear);
  };

  const handleDateClick = (dateKey) => {
    setSelectedDate(dateKey);
    setDayPanelOpen(true);
  };

  const handleNewTaskClick = (dateKey) => {
    setEditingItem(null);
    setFormDefaultDate(dateKey || new Date().toISOString().split("T")[0]);
    setFormOpen(true);
  };

  const handleEditClick = (item) => {
    setEditingItem(item);
    setFormOpen(true);
  };

  const handleDeleteRequest = (itemId, title = "this planned task") => {
    setDeleteTarget({ id: itemId, title });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await apiRequest(`/planner/items/${deleteTarget.id}`, {
        method: "DELETE",
      });
      toast.success("Planned task deleted");
      setDeleteTarget(null);
      fetchCalendar();
    } catch (err) {
      toast.error(err.message || "Failed to delete task");
    } finally {
      setDeleting(false);
    }
  };

  const activeDayData = selectedDate ? calendarData[selectedDate] : null;

  return (
    <Frame>
      <PageHeader
        title="Content Planner"
        description="Plan, assign, and track publishing schedules across content channels."
        actions={
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={() => handleNewTaskClick()}
          >
            <Plus className="h-4 w-4" />
            Add task
          </Button>
        }
        toolbar={<PlannerNav />}
      />

      <div className="mx-auto max-w-[1440px] space-y-5 p-4 sm:p-6">
        {error && Object.keys(calendarData).length === 0 ? (
          <ErrorState
            title="Could not load editorial calendar"
            description={error}
            onRetry={fetchCalendar}
          />
        ) : loading && Object.keys(calendarData).length === 0 ? (
          <div className="space-y-4">
            <MetricStripSkeleton count={6} />
            <SkeletonBlock className="h-[520px] w-full" />
          </div>
        ) : (
          <ContentCalendar
            month={month}
            year={year}
            onMonthChange={handleMonthChange}
            calendarData={calendarData}
            stats={stats}
            onDateClick={handleDateClick}
            onNewTaskClick={handleNewTaskClick}
          />
        )}

        <DayDetailPanel
          isOpen={dayPanelOpen}
          onClose={() => setDayPanelOpen(false)}
          selectedDate={selectedDate}
          dayData={activeDayData}
          onItemUpdated={fetchCalendar}
          onAddNewClick={handleNewTaskClick}
          onEditClick={handleEditClick}
          onDeleteClick={handleDeleteRequest}
          currentUserRole={currentUser?.role}
        />

        <ContentPlanForm
          isOpen={formOpen}
          onClose={() => setFormOpen(false)}
          initialData={editingItem}
          onSaved={fetchCalendar}
          defaultDate={formDefaultDate}
          teamUsers={teamUsers}
        />

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="Delete planned task"
          description={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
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