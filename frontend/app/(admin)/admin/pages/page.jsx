"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
  AlertTriangle,
  Edit3,
  ExternalLink,
  Globe2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import Frame from "@/components/admin/Frame/Frame";
import { apiRequest } from "@/components/admin/api";
import WebsitePageModal, {
  PAGE_TYPES,
  asArray,
  buildAutoSchemaJson,
  freshPage,
  preparePageForEdit,
} from "@/components/admin/Pages/WebsitePageModal";
import {
  Button,
  ConfirmDialog,
  DataTable,
  Input,
  PageHeader,
  Select,
  StatusBadge,
} from "@/components/admin/ui";

export default function WebsitePagesCMS() {
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedConfirmOpen, setSeedConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (typeFilter !== "all") params.set("pageType", typeFilter);
      if (statusFilter !== "all") params.set("status", statusFilter);

      const res = await apiRequest(`/admin/pages${params.size ? `?${params.toString()}` : ""}`);
      setPages(res.data || []);
    } catch (err) {
      setError(err.message || "Failed to load pages.");
    } finally {
      setLoading(false);
    }
  }, [search, typeFilter, statusFilter]);

  useEffect(() => {
    const timer = window.setTimeout(load, 150);
    return () => window.clearTimeout(timer);
  }, [load]);

  const stats = useMemo(
    () => ({
      total: pages.length,
      published: pages.filter((p) => p.status === "published").length,
      drafts: pages.filter((p) => p.status === "draft").length,
      noIndex: pages.filter((p) => p.seo?.noIndex).length,
    }),
    [pages],
  );

  const handleSeed = async () => {
    try {
      setSeeding(true);
      const res = await apiRequest("/admin/pages/seed", { method: "POST" });
      setSeedConfirmOpen(false);
      await load();
      toast.success(res.message || "Core pages synced live.");
    } catch (err) {
      toast.error(err.message || "Unable to seed pages.");
    } finally {
      setSeeding(false);
    }
  };

  const save = async (data, submitStatus) => {
    if (!data.title?.trim()) {
      toast.error("Please enter a page title.");
      return;
    }

    const finalSchemaJson =
      data.schemaJson || data.seo?.customSchema || buildAutoSchemaJson(data);
    const payload = {
      ...data,
      status: submitStatus || data.status || "published",
      metaTitle: data.metaTitle || data.seo?.metaTitle || data.title,
      metaDescription: data.metaDescription || data.seo?.metaDescription || "",
      h1: data.h1 || data.seo?.h1 || data.hero?.title || data.title,
      canonical: data.canonical || data.seo?.canonicalUrl || "",
      ogImage:
        data.ogImage ||
        data.seo?.ogImage ||
        data.hero?.bannerImage ||
        "/og-web-development.jpg",
      keywords: {
        primary: data.keywords?.primary || data.seo?.primaryKeyword || "",
        secondary: asArray(
          data.keywords?.secondary?.length
            ? data.keywords.secondary
            : data.seo?.secondaryKeywords,
        ),
      },
      faqs: asArray(data.faqs?.length ? data.faqs : data.seo?.faqSchema),
      schemaJson: finalSchemaJson,
    };

    try {
      setSaving(true);
      const endpoint = editing?._id ? `/admin/pages/${editing._id}` : "/admin/pages";
      const method = editing?._id ? "PUT" : "POST";
      const res = await apiRequest(endpoint, { method, body: JSON.stringify(payload) });

      setEditing(null);
      await load();
      toast.success(
        res.message ||
          (payload.status === "published"
            ? "Page published and synced live."
            : "Page saved as draft."),
      );
    } catch (err) {
      toast.error(err.message || "Unable to save page.");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/admin/pages/${deleteTarget._id}`, { method: "DELETE" });
      setDeleteTarget(null);
      await load();
      toast.success("Page deleted.");
    } catch (err) {
      toast.error(err.message || "Delete failed.");
    } finally {
      setDeleting(false);
    }
  };

  const columns = useMemo(
    () => [
      {
        key: "title",
        label: "Page",
        width: "280px",
        render: (p) => {
          const targetUrl =
            p.slug === "home" ? "https://www.kraviona.com" : `https://www.kraviona.com/${p.slug}`;
          return (
            <div className="min-w-0 max-w-[260px]">
              <button
                type="button"
                onClick={() => setEditing(preparePageForEdit(p))}
                className="block truncate text-left font-medium text-[#17211F] hover:text-[#0F5E63]"
              >
                {p.title}
              </button>
              <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] text-[#5C6865]">
                <span className="truncate">/{p.slug}</span>
                <a
                  href={targetUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#76827F] hover:text-[#0F5E63]"
                  title="Open live URL"
                >
                  <ExternalLink size={11} />
                </a>
              </div>
            </div>
          );
        },
      },
      {
        key: "pageType",
        label: "Type",
        render: (p) => (
          <span className="text-[12px] capitalize text-[#5C6865]">{p.pageType}</span>
        ),
      },
      {
        key: "keyword",
        label: "Primary keyword",
        render: (p) =>
          p.seo?.primaryKeyword ? (
            <span className="text-[13px] text-[#17211F]">{p.seo.primaryKeyword}</span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[12px] text-[#9A5209]">
              <AlertTriangle size={12} /> Missing
            </span>
          ),
      },
      {
        key: "seoHealth",
        label: "SEO health",
        render: (p) => {
          const hasTitle = Boolean(p.seo?.metaTitle || p.title);
          const hasDesc = Boolean(p.seo?.metaDescription);
          const hasKeyword = Boolean(p.seo?.primaryKeyword);
          const score = [hasTitle, hasDesc, hasKeyword].filter(Boolean).length;
          return (
            <StatusBadge
              variant={score === 3 ? "success" : score === 2 ? "warning" : "danger"}
              label={score === 3 ? "Complete" : score === 2 ? "Needs desc" : "Incomplete"}
              dot
            />
          );
        },
      },
      {
        key: "status",
        label: "Status",
        render: (p) => <StatusBadge status={p.status} dot />,
      },
      {
        key: "actions",
        label: "Actions",
        align: "right",
        render: (p) => (
          <div className="inline-flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => setEditing(preparePageForEdit(p))}
              title="Edit page"
              aria-label={`Edit ${p.title}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[#5C6865] hover:bg-[#EBF4F4] hover:text-[#0F5E63]"
            >
              <Edit3 size={14} />
            </button>
            <button
              type="button"
              onClick={() => setDeleteTarget(p)}
              title="Delete page"
              aria-label={`Delete ${p.title}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[#5C6865] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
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
    <Frame>
      <PageHeader
        title="Website Pages"
        description="Manage public page content, structured sections, SEO metadata, and live cache sync."
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => setSeedConfirmOpen(true)}
              disabled={seeding}
            >
              <RefreshCw size={14} className={seeding ? "animate-spin" : ""} />
              <span>Seed core pages</span>
            </Button>
            <Button variant="primary" onClick={() => setEditing(freshPage())}>
              <Plus size={15} />
              <span>Create page</span>
            </Button>
          </>
        }
        toolbar={
          <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search
                size={14}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#76827F]"
              />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, slug, keyword..."
                className="h-8 pl-8 text-[13px]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                aria-label="Filter by page type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="h-8 w-auto text-[13px]"
              >
                <option value="all">All page types</option>
                {PAGE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
              <Select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-8 w-auto text-[13px]"
              >
                <option value="all">All statuses</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </Select>
            </div>
          </div>
        }
      />

      <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-5 sm:px-6">
        <div className="grid grid-cols-2 divide-y divide-[#E4E7E5] rounded-[8px] border border-[#E4E7E5] bg-white sm:grid-cols-4 sm:divide-y-0 sm:divide-x">
          <div className="p-4">
            <p className="text-[12px] font-medium text-[#5C6865]">Total pages</p>
            <p className="tabular-nums mt-1 text-[20px] font-semibold text-[#17211F]">
              {stats.total}
            </p>
          </div>
          <div className="p-4">
            <p className="text-[12px] font-medium text-[#5C6865]">Published</p>
            <p className="tabular-nums mt-1 text-[20px] font-semibold text-[#156E3F]">
              {stats.published}
            </p>
          </div>
          <div className="p-4">
            <p className="text-[12px] font-medium text-[#5C6865]">Drafts</p>
            <p className="tabular-nums mt-1 text-[20px] font-semibold text-[#9A5209]">
              {stats.drafts}
            </p>
          </div>
          <div className="p-4">
            <p className="text-[12px] font-medium text-[#5C6865]">Noindex</p>
            <p className="tabular-nums mt-1 text-[20px] font-semibold text-[#17211F]">
              {stats.noIndex}
            </p>
          </div>
        </div>

        <DataTable
          columns={columns}
          rows={pages}
          loading={loading}
          error={error}
          onRetry={load}
          emptyProps={{
            icon: Globe2,
            title: "No pages found",
            description: "Seed standard core pages or create a new website page.",
            action: (
              <Button variant="primary" onClick={() => setSeedConfirmOpen(true)}>
                Seed core pages
              </Button>
            ),
          }}
        />
      </div>

      {editing && (
        <WebsitePageModal
          initialPage={editing}
          saving={saving}
          onClose={() => setEditing(null)}
          onSave={save}
        />
      )}

      <ConfirmDialog
        open={seedConfirmOpen}
        title="Seed standard core pages?"
        description="This will import or sync Home, About, Contact, Privacy, and Terms pages with full content and SEO settings."
        confirmLabel="Seed pages"
        variant="primary"
        loading={seeding}
        onConfirm={handleSeed}
        onCancel={() => setSeedConfirmOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete website page?"
        description={`"${deleteTarget?.title || "This page"}" and all of its content will be permanently removed.`}
        confirmLabel="Delete page"
        variant="danger"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </Frame>
  );
}