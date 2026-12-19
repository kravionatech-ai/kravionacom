"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Plus } from "lucide-react";
import { toast } from "react-toastify";
import Frame from "@/components/admin/Frame/Frame";
import PlannerNav from "@/components/admin/planner/PlannerNav";
import TrackerTable from "@/components/admin/planner/TrackerTable";
import ContentPlanForm from "@/components/admin/planner/ContentPlanForm";
import { apiRequest } from "@/components/admin/api";
import { Button, ConfirmDialog, PageHeader } from "@/components/admin/ui";

export default function ContentTrackerPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [teamUsers, setTeamUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);

  const [filters, setFilters] = useState({
    search: "",
    status: "",
    type: "",
    assignedTo: "",
    isOutdated: "",
  });

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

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

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams();
      if (filters.search) params.set("search", filters.search);
      if (filters.status) params.set("status", filters.status);
      if (filters.type) params.set("type", filters.type);
      if (filters.assignedTo) params.set("assignedTo", filters.assignedTo);
      if (filters.isOutdated) params.set("isOutdated", filters.isOutdated);
      params.set("limit", "200");

      const res = await apiRequest(`/planner/items?${params.toString()}`);
      if (res?.items) {
        setItems(res.items);
      }
    } catch (err) {
      setError(err.message || "Failed to fetch tracker items.");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      fetchUsers();
      fetchMe();
    }, 0);
    return () => window.clearTimeout(id);
  }, [fetchUsers, fetchMe]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      fetchItems();
    }, 0);
    return () => window.clearTimeout(id);
  }, [fetchItems]);

  const handleEditClick = (item) => {
    setEditingItem(item);
    setFormOpen(true);
  };

  const handleDeleteClick = (itemId, title = "this planned task") => {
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
      fetchItems();
    } catch (err) {
      toast.error(err.message || "Failed to delete task");
    } finally {
      setDeleting(false);
    }
  };

  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormOpen(true);
  };

  return (
    <Frame>
      <PageHeader
        title="Content Status Tracker"
        description="Monitor indexing status, active drafts, and 90-day content decay."
        meta={`${items.length} items`}
        actions={
          <Button type="button" variant="primary" size="md" onClick={handleOpenAdd}>
            <Plus className="h-4 w-4" />
            Add content item
          </Button>
        }
        toolbar={<PlannerNav />}
      />

      <div className="mx-auto max-w-[1440px] space-y-5 p-4 sm:p-6">
        <TrackerTable
          items={items}
          loading={loading}
          error={error}
          onRetry={fetchItems}
          teamUsers={teamUsers}
          filters={filters}
          onFilterChange={setFilters}
          onEditClick={handleEditClick}
          onDeleteClick={handleDeleteClick}
          onItemUpdated={fetchItems}
          currentUserRole={currentUser?.role}
        />

        <ContentPlanForm
          isOpen={formOpen}
          onClose={() => setFormOpen(false)}
          initialData={editingItem}
          onSaved={fetchItems}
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