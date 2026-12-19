"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  Edit2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "react-toastify";
import Frame from "@/components/admin/Frame/Frame";
import { apiRequest, formatDate } from "@/components/admin/api";
import {
  Button,
  ConfirmDialog,
  DataTable,
  Field,
  Input,
  PageHeader,
  Panel,
  Select,
  StatusBadge,
  StickySaveBar,
} from "@/components/admin/ui";

export default function RedirectsPage() {
  const [redirects, setRedirects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formSource, setFormSource] = useState("");
  const [formDestination, setFormDestination] = useState("");
  const [formType, setFormType] = useState("301");
  const [formActive, setFormActive] = useState(true);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchRedirects = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const query = search ? `?search=${encodeURIComponent(search)}` : "";
      const res = await apiRequest(`/admin/redirects${query}`);
      setRedirects(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.message || "Failed to fetch redirects");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const id = window.setTimeout(fetchRedirects, search ? 250 : 0);
    return () => window.clearTimeout(id);
  }, [fetchRedirects, search]);

  const openAddModal = () => {
    setEditingItem(null);
    setFormSource("");
    setFormDestination("");
    setFormType("301");
    setFormActive(true);
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setFormSource(item.source || "");
    setFormDestination(item.destination || "");
    setFormType(item.type || "301");
    setFormActive(item.active ?? true);
    setFormError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingItem(null);
    setFormError("");
  };

  const modalDirty = useMemo(() => {
    if (!editingItem) {
      return Boolean(formSource.trim() || formDestination.trim());
    }
    return (
      formSource !== (editingItem.source || "") ||
      formDestination !== (editingItem.destination || "") ||
      formType !== (editingItem.type || "301") ||
      formActive !== (editingItem.active ?? true)
    );
  }, [editingItem, formActive, formDestination, formSource, formType]);

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    setFormError("");

    const cleanSource = formSource.trim();
    const cleanDest = formDestination.trim();

    if (!cleanSource || !cleanDest) {
      setFormError("Both source and destination are required.");
      return;
    }

    if (!cleanSource.startsWith("/")) {
      setFormError("Source must start with '/' (e.g., /blog/old-slug).");
      return;
    }

    if (cleanSource === cleanDest) {
      setFormError("Source and destination cannot be identical.");
      return;
    }

    setSaving(true);
    try {
      if (editingItem) {
        await apiRequest(`/admin/redirects/${editingItem._id}`, {
          method: "PUT",
          body: JSON.stringify({
            source: cleanSource,
            destination: cleanDest,
            type: formType,
            active: formActive,
          }),
        });
        toast.success("Redirect updated");
      } else {
        await apiRequest("/admin/redirects", {
          method: "POST",
          body: JSON.stringify({
            source: cleanSource,
            destination: cleanDest,
            type: formType,
            active: formActive,
          }),
        });
        toast.success("Redirect created");
      }

      closeModal();
      fetchRedirects();
    } catch (err) {
      setFormError(err.message || "Failed to save redirect.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/admin/redirects/${deleteTarget._id}`, {
        method: "DELETE",
      });
      setRedirects((prev) =>
        prev.filter((item) => item._id !== deleteTarget._id)
      );
      toast.success("Redirect deleted");
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.message || "Failed to delete redirect.");
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleActive = useCallback(async (item) => {
    try {
      const updatedStatus = !item.active;
      await apiRequest(`/admin/redirects/${item._id}`, {
        method: "PUT",
        body: JSON.stringify({ active: updatedStatus }),
      });
      setRedirects((prev) =>
        prev.map((r) =>
          r._id === item._id ? { ...r, active: updatedStatus } : r
        )
      );
      toast.success(updatedStatus ? "Redirect enabled" : "Redirect disabled");
    } catch (err) {
      toast.error(err.message || "Failed to toggle redirect status.");
    }
  }, []);

  const columns = useMemo(
    () => [
      {
        key: "source",
        header: "Source (old URL)",
        cellClassName: "font-mono text-[12px] font-semibold text-[#0F5E63] min-w-[200px]",
        render: (item) => item.source,
      },
      {
        key: "destination",
        header: "Destination (new URL)",
        cellClassName: "font-mono text-[12px] text-[#17211F] min-w-[200px]",
        render: (item) => item.destination,
      },
      {
        key: "type",
        header: "Type",
        render: (item) => (
          <StatusBadge
            variant={item.type === "301" ? "success" : "warning"}
            label={`${item.type} ${item.type === "301" ? "Permanent" : "Temporary"}`}
          />
        ),
      },
      {
        key: "active",
        header: "Status",
        render: (item) => (
          <button
            type="button"
            onClick={() => handleToggleActive(item)}
            className="inline-flex cursor-pointer"
            title="Click to toggle status"
          >
            <StatusBadge
              variant={item.active ? "success" : "neutral"}
              label={item.active ? "Active" : "Disabled"}
              dot
            />
          </button>
        ),
      },
      {
        key: "createdAt",
        header: "Created",
        cellClassName: "whitespace-nowrap text-[12px] text-[#5C6865] tabular-nums",
        render: (item) => formatDate(item.createdAt),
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
              onClick={() => openEditModal(item)}
              title="Edit redirect"
              aria-label={`Edit ${item.source}`}
              className="h-8 w-8 p-0"
            >
              <Edit2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDeleteTarget(item)}
              title="Delete redirect"
              aria-label={`Delete ${item.source}`}
              className="h-8 w-8 p-0 text-[#B91C1C] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    [handleToggleActive]
  );

  return (
    <Frame>
      <PageHeader
        title="URL Redirects"
        description="Manage 301 permanent and 302 temporary redirect rules across the public site."
        meta={`${redirects.length} rules`}
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={fetchRedirects}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={openAddModal}
            >
              <Plus className="h-4 w-4" />
              Add redirect
            </Button>
          </>
        }
      />

      <div className="mx-auto max-w-[1440px] space-y-5 p-4 sm:p-6">
        <Panel
          title="Redirect rules"
          actions={
            <div className="relative w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#76827F]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search source or destination..."
                className="pl-9"
              />
            </div>
          }
          bodyClassName="p-0"
        >
          <DataTable
            columns={columns}
            rows={redirects}
            loading={loading}
            error={error}
            onRetry={fetchRedirects}
            stickyFirst
            stickyLast
            className="border-0 rounded-none"
            emptyProps={{
              icon: ArrowLeftRight,
              title: "No redirects configured",
              description:
                "Add a 301 or 302 rule when renaming slugs or restructuring URLs.",
              action: (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={openAddModal}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add redirect
                </Button>
              ),
            }}
          />
        </Panel>

        {modalOpen ? (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211F]/40 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="redirect-modal-title"
          >
            <div className="flex w-full max-w-lg flex-col overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
              <div className="flex items-center justify-between border-b border-[#E4E7E5] px-5 py-3.5">
                <h2
                  id="redirect-modal-title"
                  className="text-[15px] font-semibold text-[#17211F]"
                >
                  {editingItem ? "Edit redirect rule" : "Create redirect rule"}
                </h2>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={closeModal}
                  aria-label="Close"
                  className="h-8 w-8 p-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <form onSubmit={handleSave} className="space-y-4 p-5">
                {formError ? (
                  <div className="rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[12px] font-medium text-[#B91C1C]">
                    {formError}
                  </div>
                ) : null}

                <Field
                  label="Source path (from)"
                  hint="Must start with '/'"
                  required
                >
                  <Input
                    type="text"
                    required
                    value={formSource}
                    onChange={(e) => setFormSource(e.target.value)}
                    placeholder="/admin/blog/old-article-slug"
                    className="font-mono"
                  />
                </Field>

                <Field
                  label="Destination URL (to)"
                  hint="Relative path or full https:// URL"
                  required
                >
                  <Input
                    type="text"
                    required
                    value={formDestination}
                    onChange={(e) => setFormDestination(e.target.value)}
                    placeholder="/seo/old-article-slug"
                    className="font-mono"
                  />
                </Field>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Redirect type">
                    <Select
                      value={formType}
                      onChange={(e) => setFormType(e.target.value)}
                    >
                      <option value="301">301 - Permanent</option>
                      <option value="302">302 - Temporary</option>
                    </Select>
                  </Field>

                  <div className="flex items-end pb-1.5">
                    <label className="flex cursor-pointer items-center gap-2 text-[13px] font-medium text-[#17211F]">
                      <input
                        type="checkbox"
                        checked={formActive}
                        onChange={(e) => setFormActive(e.target.checked)}
                        className="h-4 w-4 rounded border-[#CFD5D2] accent-[#0F5E63]"
                      />
                      Active rule
                    </label>
                  </div>
                </div>
              </form>

              <StickySaveBar
                dirty={modalDirty}
                saving={saving}
                onSave={handleSave}
                onCancel={closeModal}
                saveLabel={editingItem ? "Save changes" : "Create redirect"}
                cancelLabel="Cancel"
                dirtyLabel={
                  editingItem ? "Unsaved changes" : "Ready to create redirect"
                }
                cleanLabel="No changes"
                className="border-t border-[#E4E7E5] rounded-none"
              />
            </div>
          </div>
        ) : null}

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="Delete redirect"
          description={`Permanently delete redirect from "${
            deleteTarget?.source || "this path"
          }"?`}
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