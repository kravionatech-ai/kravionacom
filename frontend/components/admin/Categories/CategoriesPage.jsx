"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import {
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Tag,
  Trash2,
} from "lucide-react";
import { apiRequest, formatDate } from "@/components/admin/api";
import PreviewCat from "./PreviewCat";
import EditCategory from "./EditCategory";
import {
  Button,
  ConfirmDialog,
  DataTable,
  Input,
  PageHeader,
  StatusBadge,
} from "@/components/admin/ui";

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  });

  const [prevCatID, setPrevCatID] = useState("");
  const [prevCat, setPrevCat] = useState(false);
  const [editID, setEditID] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
      });
      if (statusFilter !== "All") {
        params.set("status", statusFilter.toLowerCase());
      }
      if (search) params.set("search", search);

      const result = await apiRequest(`/categories/all?${params.toString()}`);
      setCategories(result.data || []);
      setPagination(
        result.pagination || {
          total: result.data?.length || 0,
          page,
          limit: 20,
          totalPages: 1,
        },
      );
      setSelectedIds([]);
    } catch (err) {
      setError(err.message || "Could not load categories.");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    const timeout = window.setTimeout(fetchCategories, 0);
    return () => window.clearTimeout(timeout);
  }, [fetchCategories]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await apiRequest(`/category/${deleteTarget._id}`, { method: "DELETE" });
      toast.success("Category deleted.");
      setDeleteTarget(null);
      await fetchCategories();
    } catch (err) {
      toast.error(err.message || "Could not delete category.");
    } finally {
      setBusy(false);
    }
  };

  const confirmBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    setBusy(true);
    try {
      await Promise.all(
        selectedIds.map((id) => apiRequest(`/category/${id}`, { method: "DELETE" })),
      );
      toast.success(`Deleted ${selectedIds.length} category(s).`);
      setBulkDeleteOpen(false);
      setSelectedIds([]);
      await fetchCategories();
    } catch (err) {
      toast.error(err.message || "Bulk delete failed.");
    } finally {
      setBusy(false);
    }
  };

  const columns = useMemo(
    () => [
      {
        key: "name",
        label: "Category",
        width: "260px",
        render: (cat) => (
          <div className="min-w-0 max-w-[240px]">
            <p className="truncate font-medium text-[#17211F]">{cat.name}</p>
            <p className="truncate font-mono text-[11px] text-[#5C6865]">
              /{cat.slug}
            </p>
          </div>
        ),
      },
      {
        key: "contentType",
        label: "Type",
        render: (cat) => (
          <span className="text-[12px] capitalize text-[#5C6865]">
            {cat.contentType || "all"}
          </span>
        ),
      },
      {
        key: "status",
        label: "Status",
        render: (cat) => <StatusBadge status={cat.status} dot />,
      },
      {
        key: "postCount",
        label: "Posts",
        align: "right",
        render: (cat) => (
          <span className="tabular-nums text-[13px] text-[#17211F]">
            {cat.postCount || 0}
          </span>
        ),
      },
      {
        key: "createdAt",
        label: "Created",
        align: "right",
        render: (cat) => (
          <span className="tabular-nums whitespace-nowrap text-[12px] text-[#5C6865]">
            {formatDate(cat.createdAt)}
          </span>
        ),
      },
      {
        key: "actions",
        label: "Actions",
        align: "right",
        render: (cat) => (
          <div className="inline-flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => {
                setPrevCatID(cat._id);
                setPrevCat(true);
              }}
              title="Preview category"
              aria-label={`Preview ${cat.name}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[#5C6865] transition-colors hover:bg-[#F2F4F3] hover:text-[#17211F]"
            >
              <Eye size={14} />
            </button>
            <button
              type="button"
              onClick={() => {
                setEditID(cat._id);
                setEditOpen(true);
              }}
              title="Edit category"
              aria-label={`Edit ${cat.name}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[#5C6865] transition-colors hover:bg-[#EBF4F4] hover:text-[#0F5E63]"
            >
              <Pencil size={14} />
            </button>
            <button
              type="button"
              onClick={() => setDeleteTarget(cat)}
              title="Delete category"
              aria-label={`Delete ${cat.name}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[#5C6865] transition-colors hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ),
      },
    ],
    [],
  );

  return (
    <>
      <PageHeader
        title="Categories"
        description="Organize blog posts and tech news by topical category."
        meta={
          <span className="tabular-nums rounded-[6px] border border-[#E4E7E5] bg-white px-2 py-0.5 text-[12px] font-medium text-[#5C6865]">
            {pagination.total || 0} total
          </span>
        }
        actions={
          <>
            <Button variant="secondary" onClick={fetchCategories} disabled={loading}>
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              <span>Refresh</span>
            </Button>
            <Link
              href="/admin/category/new"
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[#0F5E63] px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-[#0B4A4E]"
            >
              <Plus size={15} />
              <span>Add category</span>
            </Link>
          </>
        }
        toolbar={
          <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex rounded-[6px] border border-[#E4E7E5] bg-white p-0.5">
              {["All", "Published", "Draft", "Archived"].map((tab) => {
                const active = statusFilter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setStatusFilter(tab);
                      setPage(1);
                    }}
                    className={`rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors ${
                      active
                        ? "bg-[#EBF4F4] text-[#0F5E63]"
                        : "text-[#5C6865] hover:bg-[#F7F8F7] hover:text-[#17211F]"
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search
                size={14}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#76827F]"
              />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by name or slug..."
                className="h-8 pl-8 text-[13px]"
              />
            </div>
          </div>
        }
      />

      <div className="mx-auto max-w-[1440px] px-4 py-4 sm:px-6">
        <DataTable
          columns={columns}
          rows={categories}
          loading={loading}
          error={error}
          onRetry={fetchCategories}
          selectable
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          bulkActions={
            <button
              type="button"
              onClick={() => setBulkDeleteOpen(true)}
              className="inline-flex h-7 items-center gap-1 rounded-[6px] bg-[#B91C1C] px-2.5 text-[12px] font-medium text-white hover:bg-[#991B1B]"
            >
              <Trash2 size={12} />
              Delete
            </button>
          }
          pagination={{
            page: pagination.page || page,
            totalPages: pagination.totalPages || 1,
            total: pagination.total || 0,
            limit: pagination.limit || 20,
            itemLabel: "categories",
            onPageChange: setPage,
          }}
          emptyProps={{
            icon: Tag,
            title: search || statusFilter !== "All" ? "No matching categories" : "No categories yet",
            description:
              search || statusFilter !== "All"
                ? "Try clearing your search or status filter."
                : "Create your first category to group blog posts.",
            action: (
              <Link
                href="/admin/category/new"
                className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[#0F5E63] px-3.5 text-[13px] font-medium text-white hover:bg-[#0B4A4E]"
              >
                <Plus size={15} />
                Add category
              </Link>
            ),
          }}
        />
      </div>

      {prevCat && <PreviewCat id={prevCatID} setPreviewCat={setPrevCat} />}
      {editOpen && (
        <EditCategory
          id={editID}
          setEditPageOpen={(val) => {
            setEditOpen(val);
            if (!val) fetchCategories();
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete category?"
        description={`"${deleteTarget?.name || "This category"}" will be permanently removed.`}
        confirmLabel="Delete category"
        variant="danger"
        loading={busy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={bulkDeleteOpen}
        title={`Delete ${selectedIds.length} category(s)?`}
        description="Selected categories will be permanently removed. This cannot be undone."
        confirmLabel="Delete selected"
        variant="danger"
        loading={busy}
        onConfirm={confirmBulkDelete}
        onCancel={() => setBulkDeleteOpen(false)}
      />
    </>
  );
}