"use client";

import React, { useMemo, useState } from "react";
import { X, AlertCircle } from "lucide-react";
import { toast } from "react-toastify";
import { apiRequest } from "@/components/admin/api";
import {
  Button,
  Field,
  Input,
  Select,
  StickySaveBar,
  Textarea,
} from "@/components/admin/ui";

const CONTENT_TYPES = [
  "Blog",
  "News",
  "SEO Fix",
  "Keyword Research",
  "Social",
  "Other",
];

const STATUS_OPTIONS = [
  "Planned",
  "In Progress",
  "Done",
  "Published",
  "Indexed",
  "Needs Update",
];

const PRIORITIES = ["High", "Medium", "Low"];

function buildInitialForm(initialData, defaultDate) {
  if (initialData) {
    return {
      title: initialData.title || "",
      keyword: initialData.keyword || "",
      type: initialData.type || "Blog",
      status: initialData.status || "Planned",
      priority: initialData.priority || "Medium",
      plannedDate: initialData.plannedDate
        ? new Date(initialData.plannedDate).toISOString().split("T")[0]
        : "",
      publishedDate: initialData.publishedDate
        ? new Date(initialData.publishedDate).toISOString().split("T")[0]
        : "",
      assignedTo: initialData.assignedTo?._id || initialData.assignedTo || "",
      targetUrl: initialData.targetUrl || "",
      notes: initialData.notes || "",
      linkedPostSlug: initialData.linkedPostSlug || "",
    };
  }
  return {
    title: "",
    keyword: "",
    type: "Blog",
    status: "Planned",
    priority: "Medium",
    plannedDate: defaultDate || new Date().toISOString().split("T")[0],
    publishedDate: "",
    assignedTo: "",
    targetUrl: "",
    notes: "",
    linkedPostSlug: "",
  };
}

function ContentPlanFormInner({
  initialData,
  defaultDate,
  teamUsers,
  onSaved,
  onClose,
}) {
  const initialSnapshot = useMemo(
    () => buildInitialForm(initialData, defaultDate),
    [initialData, defaultDate]
  );
  const [formData, setFormData] = useState(initialSnapshot);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const dirty = useMemo(
    () => JSON.stringify(formData) !== JSON.stringify(initialSnapshot),
    [formData, initialSnapshot]
  );

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!formData.title.trim()) {
      setError("Title is required.");
      return;
    }
    if (!formData.plannedDate) {
      setError("Planned date is required.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const payload = {
        ...formData,
        assignedTo: formData.assignedTo || null,
        publishedDate: formData.publishedDate || null,
      };

      let result;
      if (initialData?._id) {
        result = await apiRequest(`/planner/items/${initialData._id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        toast.success("Content plan updated");
      } else {
        result = await apiRequest("/planner/items", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        toast.success("Content plan item created");
      }

      if (onSaved) onSaved(result?.item || result);
      onClose();
    } catch (err) {
      const msg = err.message || "Failed to save content plan";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#17211F]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="content-plan-modal-title"
    >
      <div className="relative flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
        <div className="flex items-center justify-between border-b border-[#E4E7E5] bg-[#FFFFFF] px-5 py-3.5">
          <div>
            <h3
              id="content-plan-modal-title"
              className="text-[15px] font-semibold text-[#17211F]"
            >
              {initialData?._id ? "Edit Content Plan" : "Create Content Plan Item"}
            </h3>
            <p className="mt-0.5 text-[12px] text-[#5C6865]">
              Schedule content or technical SEO work on the editorial calendar.
            </p>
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

        <form
          id="content-plan-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-5 py-4"
        >
          {error ? (
            <div className="flex items-center gap-2 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[12px] text-[#B91C1C]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          <Field label="Title" required>
            <Input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g., Ultimate Guide to Headless Next.js CMS"
            />
          </Field>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Target Keyword">
              <Input
                type="text"
                value={formData.keyword}
                onChange={(e) =>
                  setFormData({ ...formData, keyword: e.target.value })
                }
                placeholder="e.g., nextjs headless cms"
              />
            </Field>

            <Field label="Content Type">
              <Select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              >
                {CONTENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Planned Date" required>
              <Input
                type="date"
                required
                value={formData.plannedDate}
                onChange={(e) =>
                  setFormData({ ...formData, plannedDate: e.target.value })
                }
              />
            </Field>

            <Field label="Priority">
              <Select
                value={formData.priority}
                onChange={(e) =>
                  setFormData({ ...formData, priority: e.target.value })
                }
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Status">
              <Select
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value })
                }
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Assigned Team Member">
              <Select
                value={formData.assignedTo}
                onChange={(e) =>
                  setFormData({ ...formData, assignedTo: e.target.value })
                }
              >
                <option value="">Unassigned</option>
                {teamUsers.map((u) => (
                  <option key={u._id || u.id} value={u._id || u.id}>
                    {u.name || u.username} ({u.role})
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Target URL">
              <Input
                type="text"
                value={formData.targetUrl}
                onChange={(e) =>
                  setFormData({ ...formData, targetUrl: e.target.value })
                }
                placeholder="https://kraviona.com/blog/..."
              />
            </Field>

            <Field label="Linked Post Slug">
              <Input
                type="text"
                value={formData.linkedPostSlug}
                onChange={(e) =>
                  setFormData({ ...formData, linkedPostSlug: e.target.value })
                }
                placeholder="e.g., nextjs-headless-cms"
              />
            </Field>
          </div>

          <Field label="Notes & Editorial Instructions">
            <Textarea
              rows={3}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Outline, internal links, technical SEO focus points..."
            />
          </Field>
        </form>

        <StickySaveBar
          dirty={dirty || !initialData?._id}
          saving={loading}
          onSave={handleSubmit}
          onCancel={onClose}
          saveLabel={initialData?._id ? "Update item" : "Create plan item"}
          cancelLabel="Cancel"
          dirtyLabel={
            initialData?._id ? "Unsaved changes" : "New content plan item"
          }
          cleanLabel="No changes"
          className="border-t border-[#E4E7E5] rounded-none"
        />
      </div>
    </div>
  );
}

export default function ContentPlanForm({
  isOpen,
  onClose,
  initialData = null,
  onSaved,
  defaultDate = null,
  teamUsers = [],
}) {
  if (!isOpen) return null;

  const modalKey = `${initialData?._id || "new"}-${defaultDate || "today"}-${
    initialData?.title || ""
  }`;

  return (
    <ContentPlanFormInner
      key={modalKey}
      initialData={initialData}
      defaultDate={defaultDate}
      teamUsers={teamUsers}
      onSaved={onSaved}
      onClose={onClose}
    />
  );
}