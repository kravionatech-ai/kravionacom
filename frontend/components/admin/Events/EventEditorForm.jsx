"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { ArrowLeft, Clock, Sparkles } from "lucide-react";
import { apiRequest } from "@/components/admin/api";
import {
  ErrorState,
  Field,
  Input,
  PageHeader,
  Panel,
  Select,
  SkeletonBlock,
  StatusBadge,
  StickySaveBar,
  Textarea,
} from "@/components/admin/ui";

const BADGE_COLORS = [
  { label: "Brand Orange", value: "#F15A35" },
  { label: "Brand Teal", value: "#00CBA9" },
  { label: "Electric Blue", value: "#2563EB" },
  { label: "Gold Accent", value: "#D97706" },
  { label: "Emerald Green", value: "#059669" },
  { label: "Deep Violet", value: "#7C3AED" },
];

const INITIAL_FORM = {
  title: "",
  subtitle: "",
  badge: "Special Offer",
  badgeColor: "#F15A35",
  description: "",
  eventType: "offer",
  displayType: "modal_popup",
  ctaText: "Claim Offer",
  ctaLink: "/contact",
  secondaryCtaText: "",
  secondaryCtaLink: "",
  bannerImage: "",
  startDate: "",
  endDate: "",
  isActive: true,
  priority: 1,
  showDelaySeconds: 3,
  frequencyHours: 24,
  targetPages: "all",
};

export default function EventEditorForm({ mode = "create", eventId }) {
  const router = useRouter();
  const isEdit = mode === "edit";
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [snapshot, setSnapshot] = useState(JSON.stringify(INITIAL_FORM));

  const isDirty = useMemo(() => JSON.stringify(form) !== snapshot, [form, snapshot]);

  const loadEvent = useCallback(async () => {
    if (!isEdit || !eventId) return;
    try {
      setLoading(true);
      setLoadError("");
      const res = await apiRequest(`admin/events/${eventId}`);
      const e = res.event;
      if (e) {
        const next = {
          title: e.title || "",
          subtitle: e.subtitle || "",
          badge: e.badge || "Special Offer",
          badgeColor: e.badgeColor || "#F15A35",
          description: e.description || "",
          eventType: e.eventType || "offer",
          displayType: e.displayType || "modal_popup",
          ctaText: e.ctaText || "Claim Offer",
          ctaLink: e.ctaLink || "/contact",
          secondaryCtaText: e.secondaryCtaText || "",
          secondaryCtaLink: e.secondaryCtaLink || "",
          bannerImage: e.bannerImage || "",
          startDate: e.startDate ? new Date(e.startDate).toISOString().slice(0, 16) : "",
          endDate: e.endDate ? new Date(e.endDate).toISOString().slice(0, 16) : "",
          isActive: Boolean(e.isActive),
          priority: e.priority ?? 1,
          showDelaySeconds: e.showDelaySeconds ?? 3,
          frequencyHours: e.frequencyHours ?? 24,
          targetPages: e.targetPages || "all",
        };
        setForm(next);
        setSnapshot(JSON.stringify(next));
      }
    } catch (err) {
      setLoadError(err.message || "Event not found.");
    } finally {
      setLoading(false);
    }
  }, [eventId, isEdit]);

  useEffect(() => {
    if (!isEdit) return undefined;
    const timer = window.setTimeout(loadEvent, 0);
    return () => window.clearTimeout(timer);
  }, [isEdit, loadEvent]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (!form.title.trim()) {
      toast.error("Please provide a title for the event or offer.");
      return;
    }

    try {
      setSubmitting(true);
      if (isEdit) {
        await apiRequest(`admin/events/${eventId}`, {
          method: "PATCH",
          body: JSON.stringify(form),
        });
        toast.success("Event updated.");
      } else {
        await apiRequest("admin/events", {
          method: "POST",
          body: JSON.stringify(form),
        });
        toast.success("Event created.");
      }
      router.push("/admin/events");
    } catch (err) {
      toast.error(err.message || "Failed to save event.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1440px] space-y-4 px-4 py-6 sm:px-6">
        <SkeletonBlock className="h-12 w-full" />
        <div className="grid gap-5 lg:grid-cols-12">
          <SkeletonBlock className="h-96 lg:col-span-7" />
          <SkeletonBlock className="h-72 lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <ErrorState title="Could not load event" message={loadError} onRetry={loadEvent} />
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col">
      <PageHeader
        title={isEdit ? "Edit Event / Offer" : "Create Event / Offer"}
        description="Configure promotional popups, banners, webinar announcements, and scheduling."
        meta={
          <StatusBadge
            status={form.isActive ? "active" : "inactive"}
            label={form.isActive ? "Active" : "Inactive"}
            dot
          />
        }
        actions={
          <Link
            href="/admin/events"
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[#E4E7E5] bg-white px-3 text-[13px] font-medium text-[#17211F] transition-colors hover:bg-[#F7F8F7]"
          >
            <ArrowLeft size={14} />
            <span>Back to events</span>
          </Link>
        }
      />

      <div className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <form onSubmit={handleSubmit} className="space-y-5 lg:col-span-7">
            <Panel title="Core event & offer details" bodyClassName="space-y-4 p-4 sm:p-5">
              <Field label="Title" required>
                <Input
                  name="title"
                  required
                  placeholder="e.g., Special Launch Offer: 30% Off Next.js & AI Web Builds"
                  value={form.title}
                  onChange={handleChange}
                />
              </Field>

              <Field label="Tagline / Subtitle">
                <Input
                  name="subtitle"
                  placeholder="e.g., Limited to first 5 enterprise clients this month"
                  value={form.subtitle}
                  onChange={handleChange}
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Badge label">
                  <Input
                    name="badge"
                    placeholder="Special Offer"
                    value={form.badge}
                    onChange={handleChange}
                  />
                </Field>
                <Field label="Badge color">
                  <div className="flex h-9 items-center gap-2">
                    {BADGE_COLORS.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, badgeColor: c.value }))}
                        className={`h-6 w-6 rounded-full border-2 transition-transform ${
                          form.badgeColor === c.value
                            ? "scale-110 border-[#17211F]"
                            : "border-transparent hover:scale-105"
                        }`}
                        style={{ backgroundColor: c.value }}
                        title={c.label}
                      />
                    ))}
                  </div>
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Event type">
                  <Select name="eventType" value={form.eventType} onChange={handleChange}>
                    <option value="offer">Offer / Promotional discount</option>
                    <option value="event">Live event / Meetup</option>
                    <option value="webinar">Online webinar</option>
                    <option value="announcement">Company announcement</option>
                  </Select>
                </Field>

                <Field label="Display format">
                  <Select name="displayType" value={form.displayType} onChange={handleChange}>
                    <option value="modal_popup">Modal popup (Center overlay)</option>
                    <option value="top_banner">Top banner notification bar</option>
                    <option value="floating_card">Floating bottom card</option>
                  </Select>
                </Field>
              </div>

              <Field label="Full description">
                <Textarea
                  name="description"
                  rows={4}
                  placeholder="Explain the offer, benefits, and eligibility..."
                  value={form.description}
                  onChange={handleChange}
                />
              </Field>

              <Field label="Banner image URL (optional)">
                <Input
                  name="bannerImage"
                  placeholder="https://... or /og-image.jpg"
                  value={form.bannerImage}
                  onChange={handleChange}
                />
              </Field>
            </Panel>

            <Panel title="Call to action" bodyClassName="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
              <Field label="Primary CTA label">
                <Input name="ctaText" value={form.ctaText} onChange={handleChange} />
              </Field>
              <Field label="Primary CTA link">
                <Input name="ctaLink" value={form.ctaLink} onChange={handleChange} />
              </Field>
              <Field label="Secondary CTA label (optional)">
                <Input
                  name="secondaryCtaText"
                  value={form.secondaryCtaText}
                  onChange={handleChange}
                  placeholder="View case studies"
                />
              </Field>
              <Field label="Secondary CTA link">
                <Input
                  name="secondaryCtaLink"
                  value={form.secondaryCtaLink}
                  onChange={handleChange}
                  placeholder="/case-studies"
                />
              </Field>
            </Panel>

            <Panel title="Timing, targeting & status" bodyClassName="space-y-4 p-4 sm:p-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Delay (seconds)">
                  <Input
                    type="number"
                    name="showDelaySeconds"
                    min={0}
                    max={60}
                    value={form.showDelaySeconds}
                    onChange={handleChange}
                  />
                </Field>
                <Field label="Frequency (hours)">
                  <Input
                    type="number"
                    name="frequencyHours"
                    min={0}
                    value={form.frequencyHours}
                    onChange={handleChange}
                  />
                </Field>
                <Field label="Priority score">
                  <Input
                    type="number"
                    name="priority"
                    min={0}
                    value={form.priority}
                    onChange={handleChange}
                  />
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Target pages">
                  <Select name="targetPages" value={form.targetPages} onChange={handleChange}>
                    <option value="all">All website pages</option>
                    <option value="home_only">Homepage only</option>
                    <option value="services_only">Services pages only</option>
                    <option value="blog_only">Blog &amp; news only</option>
                  </Select>
                </Field>
                <Field label="Expiration date (optional)">
                  <Input
                    type="datetime-local"
                    name="endDate"
                    value={form.endDate}
                    onChange={handleChange}
                  />
                </Field>
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] px-3.5 py-2.5">
                <div>
                  <span className="text-[13px] font-medium text-[#17211F]">
                    Active on live site
                  </span>
                  <p className="text-[12px] text-[#5C6865]">
                    When enabled, visitors on kraviona.com can see this event.
                  </p>
                </div>
                <input
                  type="checkbox"
                  name="isActive"
                  checked={form.isActive}
                  onChange={handleChange}
                  className="h-4 w-4 accent-[#0F5E63]"
                />
              </label>
            </Panel>
          </form>

          <div className="lg:col-span-5">
            <Panel
              title="Live website preview"
              description="Simulated popup card preview."
              className="lg:sticky lg:top-[132px]"
              bodyClassName="p-4"
            >
              <div className="rounded-[8px] border border-[#2C3A37] bg-[#123035] p-5 text-white">
                <div
                  className="inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-white"
                  style={{ backgroundColor: form.badgeColor || "#F15A35" }}
                >
                  <Sparkles className="h-3 w-3" />
                  <span>{form.badge || "Special Offer"}</span>
                </div>

                <h3 className="mt-3 text-[18px] font-semibold leading-snug">
                  {form.title || "Your event or promotional offer title"}
                </h3>

                {form.subtitle && (
                  <p className="mt-1 text-[12px] font-medium text-[#A6E2DD]">
                    {form.subtitle}
                  </p>
                )}

                <p className="mt-2.5 line-clamp-3 text-[13px] leading-relaxed text-white/80">
                  {form.description ||
                    "Describe the discount, upcoming webinar, or announcement details."}
                </p>

                {form.endDate && (
                  <div className="mt-3 flex items-center justify-center gap-2 rounded-[6px] border border-white/15 bg-black/25 px-3 py-1.5 font-mono text-[12px] text-[#A6E2DD]">
                    <Clock className="h-3.5 w-3.5" />
                    <span>Countdown timer enabled</span>
                  </div>
                )}

                <div className="mt-4 flex flex-col gap-2">
                  <div className="rounded-[6px] bg-[#0F5E63] py-2 text-center text-[13px] font-medium text-white">
                    {form.ctaText || "Claim Offer"}
                  </div>
                  {form.secondaryCtaText && (
                    <div className="rounded-[6px] border border-white/20 bg-white/5 py-2 text-center text-[13px] text-white/85">
                      {form.secondaryCtaText}
                    </div>
                  )}
                </div>
              </div>
            </Panel>
          </div>
        </div>
      </div>

      <StickySaveBar
        dirty={isDirty}
        saving={submitting}
        onCancel={() => {
          setForm(JSON.parse(snapshot));
        }}
        onSave={handleSubmit}
        saveLabel={isEdit ? "Save changes" : "Create & publish"}
      />
    </div>
  );
}