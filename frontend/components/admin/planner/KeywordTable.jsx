"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  CalendarPlus,
  Edit2,
  Trash2,
  ExternalLink,
  KeyRound,
  X,
} from "lucide-react";
import { toast } from "react-toastify";
import StatusBadge from "./StatusBadge";
import { apiRequest } from "@/components/admin/api";
import {
  Button,
  ConfirmDialog,
  DataTable,
  Field,
  Input,
  Panel,
  Select,
  StickySaveBar,
  Textarea,
} from "@/components/admin/ui";

const INTENTS = [
  "Informational",
  "Commercial",
  "Transactional",
  "Navigational",
];

const KEYWORD_STATUSES = [
  "Researched",
  "Assigned",
  "In Content Plan",
  "Published",
  "Ranking",
];

function KeywordModalForm({
  editingKeyword,
  onClose,
  onSaved,
}) {
  const initialSnapshot = useMemo(
    () =>
      editingKeyword
        ? {
            keyword: editingKeyword.keyword || "",
            intent: editingKeyword.intent || "Informational",
            monthlyVolume: editingKeyword.monthlyVolume || 0,
            difficulty: editingKeyword.difficulty || 0,
            cluster: editingKeyword.cluster || "General",
            targetUrl: editingKeyword.targetUrl || "",
            status: editingKeyword.status || "Researched",
            notes: editingKeyword.notes || "",
          }
        : {
            keyword: "",
            intent: "Informational",
            monthlyVolume: 0,
            difficulty: 0,
            cluster: "General",
            targetUrl: "",
            status: "Researched",
            notes: "",
          },
    [editingKeyword]
  );

  const [form, setForm] = useState(initialSnapshot);
  const [saving, setSaving] = useState(false);

  const dirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(initialSnapshot),
    [form, initialSnapshot]
  );

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!form.keyword.trim()) {
      toast.error("Keyword is required");
      return;
    }

    try {
      setSaving(true);
      if (editingKeyword?._id) {
        await apiRequest(`/planner/keywords/${editingKeyword._id}`, {
          method: "PATCH",
          body: JSON.stringify(form),
        });
        toast.success("Keyword updated");
      } else {
        await apiRequest("/planner/keywords", {
          method: "POST",
          body: JSON.stringify(form),
        });
        toast.success("Keyword added");
      }
      onClose();
      if (onSaved) onSaved();
    } catch (err) {
      toast.error(err.message || "Failed to save keyword");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211F]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="keyword-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
        <div className="flex items-center justify-between border-b border-[#E4E7E5] px-5 py-3.5">
          <h3
            id="keyword-modal-title"
            className="text-[15px] font-semibold text-[#17211F]"
          >
            {editingKeyword ? "Edit keyword" : "Add target keyword"}
          </h3>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Close keyword modal"
            className="h-8 w-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-3.5 overflow-y-auto px-5 py-4"
        >
          <Field label="Keyword" required>
            <Input
              type="text"
              required
              value={form.keyword}
              onChange={(e) => setForm({ ...form, keyword: e.target.value })}
              placeholder="e.g., website development services"
            />
          </Field>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Search Intent">
              <Select
                value={form.intent}
                onChange={(e) => setForm({ ...form, intent: e.target.value })}
              >
                {INTENTS.map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Topic Cluster">
              <Input
                type="text"
                value={form.cluster}
                onChange={(e) => setForm({ ...form, cluster: e.target.value })}
                placeholder="e.g., Web Design, SEO, AI"
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="Monthly Volume">
              <Input
                type="number"
                min="0"
                value={form.monthlyVolume}
                onChange={(e) =>
                  setForm({ ...form, monthlyVolume: e.target.value })
                }
              />
            </Field>

            <Field label="Difficulty (0-100)">
              <Input
                type="number"
                min="0"
                max="100"
                value={form.difficulty}
                onChange={(e) =>
                  setForm({ ...form, difficulty: e.target.value })
                }
              />
            </Field>

            <Field label="Status">
              <Select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                {KEYWORD_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label="Target Landing / Ranking URL">
            <Input
              type="text"
              value={form.targetUrl}
              onChange={(e) => setForm({ ...form, targetUrl: e.target.value })}
              placeholder="https://kraviona.com/..."
            />
          </Field>

          <Field label="Notes">
            <Textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="SERP competitors, secondary keywords..."
            />
          </Field>
        </form>

        <StickySaveBar
          dirty={dirty || !editingKeyword}
          saving={saving}
          onSave={handleSubmit}
          onCancel={onClose}
          saveLabel="Save keyword"
          cancelLabel="Cancel"
          dirtyLabel={editingKeyword ? "Unsaved changes" : "New target keyword"}
          cleanLabel="No changes"
          className="border-t border-[#E4E7E5] rounded-none"
        />
      </div>
    </div>
  );
}

function PlanFromKeywordModal({
  planningKeyword,
  teamUsers,
  onClose,
  onScheduled,
}) {
  const [planForm, setPlanForm] = useState(() => ({
    title: `Complete Guide to ${
      planningKeyword.keyword.charAt(0).toUpperCase() +
      planningKeyword.keyword.slice(1)
    }`,
    type: "Blog",
    plannedDate: new Date().toISOString().split("T")[0],
    assignedTo: "",
    priority: "Medium",
    notes: planningKeyword.notes || "",
  }));
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!planForm.title.trim()) {
      toast.error("Article / Task title is required");
      return;
    }

    try {
      setSaving(true);
      await apiRequest(`/planner/keywords/${planningKeyword._id}/plan`, {
        method: "POST",
        body: JSON.stringify(planForm),
      });
      toast.success("Task scheduled to Content Calendar");
      onClose();
      if (onScheduled) onScheduled();
    } catch (err) {
      toast.error(err.message || "Failed to schedule plan from keyword");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211F]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="plan-from-kw-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
        <div className="flex items-start justify-between border-b border-[#E4E7E5] px-5 py-3.5">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0F5E63]">
              Calendar Integration
            </span>
            <h3
              id="plan-from-kw-title"
              className="mt-0.5 text-[15px] font-semibold text-[#17211F]"
            >
              Create plan from &quot;{planningKeyword.keyword}&quot;
            </h3>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Close modal"
            className="h-8 w-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 p-5">
          <Field label="Article / Task Title" required>
            <Input
              type="text"
              required
              value={planForm.title}
              onChange={(e) =>
                setPlanForm({ ...planForm, title: e.target.value })
              }
            />
          </Field>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Planned Date" required>
              <Input
                type="date"
                required
                value={planForm.plannedDate}
                onChange={(e) =>
                  setPlanForm({ ...planForm, plannedDate: e.target.value })
                }
              />
            </Field>

            <Field label="Priority">
              <Select
                value={planForm.priority}
                onChange={(e) =>
                  setPlanForm({ ...planForm, priority: e.target.value })
                }
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </Select>
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Content Type">
              <Select
                value={planForm.type}
                onChange={(e) =>
                  setPlanForm({ ...planForm, type: e.target.value })
                }
              >
                <option value="Blog">Blog</option>
                <option value="News">News</option>
                <option value="SEO Fix">SEO Fix</option>
                <option value="Social">Social</option>
              </Select>
            </Field>

            <Field label="Assignee">
              <Select
                value={planForm.assignedTo}
                onChange={(e) =>
                  setPlanForm({ ...planForm, assignedTo: e.target.value })
                }
              >
                <option value="">Unassigned</option>
                {teamUsers.map((u) => (
                  <option key={u._id || u.id} value={u._id || u.id}>
                    {u.name || u.username}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E4E7E5] pt-3">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? "Scheduling..." : "Save to calendar"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function KeywordTable({
  keywords = [],
  clusters = [],
  loading = false,
  error = "",
  teamUsers = [],
  onRefresh,
  currentUserRole,
}) {
  const [search, setSearch] = useState("");
  const [selectedCluster, setSelectedCluster] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");

  const [keywordModalOpen, setKeywordModalOpen] = useState(false);
  const [editingKeyword, setEditingKeyword] = useState(null);

  const [planningKeyword, setPlanningKeyword] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filteredKeywords = useMemo(
    () =>
      keywords.filter((k) => {
        const matchSearch =
          !search ||
          k.keyword?.toLowerCase().includes(search.toLowerCase()) ||
          k.cluster?.toLowerCase().includes(search.toLowerCase()) ||
          k.notes?.toLowerCase().includes(search.toLowerCase());
        const matchCluster = !selectedCluster || k.cluster === selectedCluster;
        const matchStatus = !selectedStatus || k.status === selectedStatus;
        return matchSearch && matchCluster && matchStatus;
      }),
    [keywords, search, selectedCluster, selectedStatus]
  );

  const handleOpenAddKeyword = () => {
    setEditingKeyword(null);
    setKeywordModalOpen(true);
  };

  const handleOpenEditKeyword = (kw) => {
    setEditingKeyword(kw);
    setKeywordModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await apiRequest(`/planner/keywords/${deleteTarget._id}`, {
        method: "DELETE",
      });
      toast.success("Keyword deleted");
      setDeleteTarget(null);
      if (onRefresh) onRefresh();
    } catch (err) {
      toast.error(err.message || "Failed to delete keyword");
    } finally {
      setDeleting(false);
    }
  };

  const isSuperAdmin = currentUserRole === "admin";

  const columns = useMemo(
    () => [
      {
        key: "keyword",
        header: "Keyword",
        cellClassName:
          "font-mono font-semibold text-[#17211F] min-w-[200px] max-w-[280px]",
        render: (kw) => <span className="truncate block">{kw.keyword}</span>,
      },
      {
        key: "intent",
        header: "Intent",
        render: (kw) => (
          <span className="inline-flex items-center rounded-[6px] border border-[#E4E7E5] bg-[#F2F4F3] px-2 py-0.5 text-[11px] font-medium text-[#17211F]">
            {kw.intent}
          </span>
        ),
      },
      {
        key: "monthlyVolume",
        header: "Monthly vol",
        headerClassName: "text-right",
        cellClassName: "text-right font-mono text-[12px] text-[#17211F] tabular-nums",
        render: (kw) =>
          kw.monthlyVolume ? kw.monthlyVolume.toLocaleString() : "—",
      },
      {
        key: "difficulty",
        header: "Difficulty",
        headerClassName: "text-right",
        cellClassName: "text-right tabular-nums",
        render: (kw) => {
          const difficultyColor =
            kw.difficulty > 70
              ? "text-[#B91C1C]"
              : kw.difficulty > 40
              ? "text-[#9A5209]"
              : "text-[#156E3F]";
          return (
            <span className={`text-[12px] font-semibold ${difficultyColor}`}>
              {kw.difficulty}/100
            </span>
          );
        },
      },
      {
        key: "cluster",
        header: "Topic cluster",
        render: (kw) => (
          <span className="inline-flex items-center rounded-[6px] border border-[#0F5E63]/20 bg-[#EBF4F4] px-2 py-0.5 text-[11px] font-medium text-[#0F5E63]">
            {kw.cluster || "General"}
          </span>
        ),
      },
      {
        key: "targetUrl",
        header: "Target URL",
        cellClassName: "max-w-[220px]",
        render: (kw) =>
          kw.targetUrl ? (
            <a
              href={kw.targetUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex max-w-full items-center gap-1 text-[12px] font-medium text-[#0F5E63] hover:underline"
            >
              <ExternalLink className="h-3 w-3 shrink-0" />
              <span className="truncate">{kw.targetUrl}</span>
            </a>
          ) : (
            <span className="text-[#76827F]">—</span>
          ),
      },
      {
        key: "status",
        header: "Status",
        render: (kw) => <StatusBadge status={kw.status} />,
      },
      {
        key: "actions",
        header: "Actions",
        headerClassName: "text-right",
        cellClassName: "text-right whitespace-nowrap",
        render: (kw) => (
          <div className="inline-flex items-center gap-1.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setPlanningKeyword(kw)}
              title="Create Content Plan from Keyword"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              Plan item
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleOpenEditKeyword(kw)}
              title="Edit keyword"
              aria-label={`Edit ${kw.keyword}`}
              className="h-7 w-7 p-0"
            >
              <Edit2 className="h-3.5 w-3.5" />
            </Button>

            {isSuperAdmin ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setDeleteTarget(kw)}
                title="Delete keyword"
                aria-label={`Delete ${kw.keyword}`}
                className="h-7 w-7 p-0 text-[#B91C1C] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            ) : null}
          </div>
        ),
      },
    ],
    [isSuperAdmin]
  );

  return (
    <div className="space-y-4">
      <Panel
        title="Keyword topic clusters"
        meta={`${clusters.length} topic groups`}
      >
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCluster("")}
            className={`rounded-[6px] border px-2.5 py-1 text-[12px] font-medium transition-colors tabular-nums ${
              !selectedCluster
                ? "border-[#0F5E63] bg-[#EBF4F4] text-[#0F5E63]"
                : "border-[#E4E7E5] bg-[#FFFFFF] text-[#5C6865] hover:bg-[#F7F8F7] hover:text-[#17211F]"
            }`}
          >
            All clusters ({keywords.length})
          </button>
          {clusters.map((c) => {
            const count = keywords.filter((k) => k.cluster === c).length;
            const isSelected = selectedCluster === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setSelectedCluster(isSelected ? "" : c)}
                className={`inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1 text-[12px] font-medium transition-colors tabular-nums ${
                  isSelected
                    ? "border-[#0F5E63] bg-[#EBF4F4] text-[#0F5E63]"
                    : "border-[#E4E7E5] bg-[#FFFFFF] text-[#5C6865] hover:bg-[#F7F8F7] hover:text-[#17211F]"
                }`}
              >
                <span>{c}</span>
                <span className="text-[11px] text-[#76827F]">({count})</span>
              </button>
            );
          })}
        </div>
      </Panel>

      <div className="flex flex-col justify-between gap-3 rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF] p-3 sm:flex-row sm:items-center">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#76827F]" />
            <Input
              type="text"
              placeholder="Search keyword or cluster..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-auto min-w-[140px]"
          >
            <option value="">All statuses</option>
            {KEYWORD_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </div>

        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={handleOpenAddKeyword}
        >
          <Plus className="h-4 w-4" />
          Add keyword
        </Button>
      </div>

      <DataTable
        columns={columns}
        rows={filteredKeywords}
        loading={loading}
        error={error}
        onRetry={onRefresh}
        stickyFirst
        stickyLast
        emptyProps={{
          icon: KeyRound,
          title: "No keywords found",
          description: "Add target keywords to organize topical clusters and editorial plans.",
          action: (
            <Button type="button" variant="primary" size="sm" onClick={handleOpenAddKeyword}>
              <Plus className="h-3.5 w-3.5" />
              Add keyword
            </Button>
          ),
        }}
      />

      {keywordModalOpen ? (
        <KeywordModalForm
          key={editingKeyword?._id || "new-keyword"}
          editingKeyword={editingKeyword}
          onClose={() => setKeywordModalOpen(false)}
          onSaved={onRefresh}
        />
      ) : null}

      {planningKeyword ? (
        <PlanFromKeywordModal
          key={planningKeyword._id}
          planningKeyword={planningKeyword}
          teamUsers={teamUsers}
          onClose={() => setPlanningKeyword(null)}
          onScheduled={onRefresh}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete keyword"
        description={`Permanently delete "${deleteTarget?.keyword || "this keyword"}"? This action cannot be undone.`}
        confirmLabel="Delete"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}