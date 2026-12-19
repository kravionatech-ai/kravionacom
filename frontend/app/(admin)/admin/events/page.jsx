"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import {
  Edit3,
  Eye,
  Megaphone,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import Frame from "@/components/admin/Frame/Frame";
import { apiRequest, formatDate } from "@/components/admin/api";
import {
  Button,
  ConfirmDialog,
  DataTable,
  Input,
  PageHeader,
  Select,
  StatusBadge,
} from "@/components/admin/ui";

const EVENT_TYPES = [
  { id: "all", label: "All types" },
  { id: "offer", label: "Offers & discounts" },
  { id: "event", label: "Live events" },
  { id: "webinar", label: "Webinars" },
  { id: "announcement", label: "Announcements" },
];

const DISPLAY_FORMATS = {
  modal_popup: "Modal popup",
  top_banner: "Top banner",
  floating_card: "Floating card",
};

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [togglingId, setTogglingId] = useState(null);
  const [previewEvent, setPreviewEvent] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      if (typeFilter !== "all") params.append("type", typeFilter);
      if (statusFilter !== "all") params.append("status", statusFilter);

      const res = await apiRequest(`admin/events?${params.toString()}`);
      setEvents(res.events || []);
    } catch (err) {
      setError(err.message || "Unable to load events.");
    } finally {
      setLoading(false);
    }
  }, [search, typeFilter, statusFilter]);

  useEffect(() => {
    const timer = window.setTimeout(fetchEvents, 0);
    return () => window.clearTimeout(timer);
  }, [fetchEvents]);

  const handleToggle = useCallback(async (event) => {
    try {
      setTogglingId(event._id);
      const res = await apiRequest(`admin/events/${event._id}/toggle`, {
        method: "PATCH",
      });
      setEvents((prev) =>
        prev.map((e) => (e._id === event._id ? { ...e, isActive: res.isActive } : e)),
      );
      toast.success(
        `"${event.title}" is now ${res.isActive ? "active on website" : "inactive"}.`,
      );
    } catch (err) {
      toast.error(err.message || "Failed to toggle status.");
    } finally {
      setTogglingId(null);
    }
  }, []);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`admin/events/${deleteTarget._id}`, { method: "DELETE" });
      setEvents((prev) => prev.filter((e) => e._id !== deleteTarget._id));
      toast.success("Event deleted.");
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.message || "Failed to delete event.");
    } finally {
      setDeleting(false);
    }
  };

  const activeCount = useMemo(() => events.filter((e) => e.isActive).length, [events]);
  const totalViews = useMemo(
    () => events.reduce((sum, e) => sum + (e.viewsCount || 0), 0),
    [events],
  );
  const totalClicks = useMemo(
    () => events.reduce((sum, e) => sum + (e.clicksCount || 0), 0),
    [events],
  );

  const columns = useMemo(
    () => [
      {
        key: "title",
        label: "Campaign",
        width: "280px",
        render: (event) => (
          <div className="min-w-0 max-w-[260px]">
            <Link
              href={`/admin/events/${event._id}`}
              className="block truncate font-medium text-[#17211F] hover:text-[#0F5E63]"
            >
              {event.title}
            </Link>
            <p className="truncate text-[12px] text-[#5C6865]">
              {event.subtitle || event.badge || "Offer"}
            </p>
          </div>
        ),
      },
      {
        key: "format",
        label: "Format",
        render: (event) => (
          <span className="text-[12px] text-[#5C6865]">
            {DISPLAY_FORMATS[event.displayType] || "Modal popup"}
          </span>
        ),
      },
      {
        key: "status",
        label: "Status",
        render: (event) => (
          <button
            type="button"
            onClick={() => handleToggle(event)}
            disabled={togglingId === event._id}
            className="cursor-pointer disabled:opacity-50"
            title="Click to toggle active status"
          >
            <StatusBadge
              status={event.isActive ? "active" : "inactive"}
              label={event.isActive ? "Active" : "Inactive"}
              dot
            />
          </button>
        ),
      },
      {
        key: "impressions",
        label: "Views / Clicks",
        align: "right",
        render: (event) => (
          <span className="tabular-nums text-[12px] text-[#17211F]">
            {(event.viewsCount || 0).toLocaleString()} / {(event.clicksCount || 0).toLocaleString()}
          </span>
        ),
      },
      {
        key: "endDate",
        label: "Ends",
        align: "right",
        render: (event) => (
          <span className="tabular-nums whitespace-nowrap text-[12px] text-[#5C6865]">
            {event.endDate ? formatDate(event.endDate) : "Ongoing"}
          </span>
        ),
      },
      {
        key: "actions",
        label: "Actions",
        align: "right",
        render: (event) => (
          <div className="inline-flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => setPreviewEvent(event)}
              title="Live preview"
              aria-label={`Preview ${event.title}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[#5C6865] hover:bg-[#F2F4F3] hover:text-[#17211F]"
            >
              <Eye size={14} />
            </button>
            <Link
              href={`/admin/events/${event._id}`}
              title="Edit event"
              aria-label={`Edit ${event.title}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[#5C6865] hover:bg-[#EBF4F4] hover:text-[#0F5E63]"
            >
              <Edit3 size={14} />
            </Link>
            <button
              type="button"
              onClick={() => setDeleteTarget(event)}
              title="Delete event"
              aria-label={`Delete ${event.title}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[#5C6865] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ),
      },
    ],
    [handleToggle, togglingId],
  );

  return (
    <Frame>
      <PageHeader
        title="Events & Offers"
        description="Manage website popups, banners, webinars, and promotional offers."
        actions={
          <>
            <Button variant="secondary" onClick={fetchEvents} disabled={loading}>
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              <span>Refresh</span>
            </Button>
            <Link
              href="/admin/events/new"
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[#0F5E63] px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-[#0B4A4E]"
            >
              <Plus size={15} />
              <span>Create event</span>
            </Link>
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
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search title, badge, subtitle..."
                className="h-8 pl-8 text-[13px]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                aria-label="Filter by event type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="h-8 w-auto text-[13px]"
              >
                {EVENT_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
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
                <option value="active">Active only</option>
                <option value="inactive">Inactive only</option>
              </Select>
            </div>
          </div>
        }
      />

      <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-5 sm:px-6">
        <div className="grid grid-cols-2 divide-y divide-[#E4E7E5] rounded-[8px] border border-[#E4E7E5] bg-white sm:grid-cols-4 sm:divide-y-0 sm:divide-x">
          <div className="p-4">
            <p className="text-[12px] font-medium text-[#5C6865]">Total campaigns</p>
            <p className="tabular-nums mt-1 text-[20px] font-semibold text-[#17211F]">
              {events.length}
            </p>
          </div>
          <div className="p-4">
            <p className="text-[12px] font-medium text-[#5C6865]">Active on site</p>
            <p className="tabular-nums mt-1 text-[20px] font-semibold text-[#156E3F]">
              {activeCount}
            </p>
          </div>
          <div className="p-4">
            <p className="text-[12px] font-medium text-[#5C6865]">Total impressions</p>
            <p className="tabular-nums mt-1 text-[20px] font-semibold text-[#17211F]">
              {totalViews.toLocaleString()}
            </p>
          </div>
          <div className="p-4">
            <p className="text-[12px] font-medium text-[#5C6865]">CTA clicks</p>
            <p className="tabular-nums mt-1 text-[20px] font-semibold text-[#0F5E63]">
              {totalClicks.toLocaleString()}
            </p>
          </div>
        </div>

        <DataTable
          columns={columns}
          rows={events}
          loading={loading}
          error={error}
          onRetry={fetchEvents}
          emptyProps={{
            icon: Megaphone,
            title: "No events or offers found",
            description: "Create a promotional offer, webinar, or announcement popup for kraviona.com.",
            action: (
              <Link
                href="/admin/events/new"
                className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[#0F5E63] px-3.5 text-[13px] font-medium text-white hover:bg-[#0B4A4E]"
              >
                <Plus size={15} />
                Create event
              </Link>
            ),
          }}
        />
      </div>

      {previewEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211F]/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewEvent(null)}
        >
          <div
            className="relative w-full max-w-lg overflow-hidden rounded-[8px] border border-[#2C3A37] bg-[#123035] p-6 text-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewEvent(null)}
              aria-label="Close preview"
              className="absolute right-4 top-4 flex h-7 w-7 items-center justify-center rounded-[6px] bg-white/10 text-white/80 hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>

            <div
              className="mb-3 inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-white"
              style={{ backgroundColor: previewEvent.badgeColor || "#0F5E63" }}
            >
              <Sparkles className="h-3 w-3" />
              <span>{previewEvent.badge || "Special Offer"}</span>
            </div>

            <h2 className="text-[20px] font-semibold leading-snug">{previewEvent.title}</h2>
            {previewEvent.subtitle && (
              <p className="mt-1 text-[13px] font-medium text-[#A6E2DD]">
                {previewEvent.subtitle}
              </p>
            )}
            {previewEvent.description && (
              <p className="mt-3 text-[13px] leading-relaxed text-white/80">
                {previewEvent.description}
              </p>
            )}

            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <a
                href={previewEvent.ctaLink || "#"}
                target="_blank"
                rel="noreferrer"
                className="flex-1 rounded-[6px] bg-[#0F5E63] py-2.5 text-center text-[13px] font-medium text-white hover:bg-[#0B4A4E]"
              >
                {previewEvent.ctaText || "Claim Offer"}
              </a>
              {previewEvent.secondaryCtaText && (
                <a
                  href={previewEvent.secondaryCtaLink || "#"}
                  className="rounded-[6px] border border-white/20 bg-white/5 px-4 py-2.5 text-center text-[13px] font-medium text-white"
                >
                  {previewEvent.secondaryCtaText}
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete event?"
        description={`"${deleteTarget?.title || "This event"}" will be permanently removed.`}
        confirmLabel="Delete event"
        variant="danger"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </Frame>
  );
}