"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BriefcaseBusiness,
  Edit3,
  ExternalLink,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Star,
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
  Textarea,
} from "@/components/admin/ui";

const STATUSES = ["draft", "published", "paused", "closed", "archived"];
const EMPLOYMENT_TYPES = [
  "full-time",
  "part-time",
  "contract",
  "internship",
  "temporary",
  "freelance",
];
const WORKPLACE_TYPES = ["on-site", "hybrid", "remote"];
const EXPERIENCE_LEVELS = [
  "entry",
  "junior",
  "mid",
  "senior",
  "lead",
  "executive",
];

const freshCareer = () => ({
  jobTitle: "",
  slug: "",
  summary: "",
  content: "",
  department: "Engineering",
  employmentType: "full-time",
  workplaceType: "on-site",
  location: { country: "India", state: "", city: "", address: "", postalCode: "" },
  experience: { minimumYears: 0, maximumYears: "", level: "mid" },
  compensation: {
    minimum: "",
    maximum: "",
    currency: "INR",
    period: "year",
    isDisclosed: false,
    notes: "",
  },
  responsibilities: "",
  requirements: "",
  preferredQualifications: "",
  skills: "",
  benefits: "",
  openings: 1,
  application: { email: "", url: "", deadline: "", instructions: "" },
  status: "draft",
  isFeatured: false,
  sortOrder: 0,
  seo: { metaTitle: "", metaDescription: "", keywords: "", canonicalUrl: "", noIndex: false },
});

const joinLines = (value) => (Array.isArray(value) ? value.join("\n") : "");
const splitLines = (value) =>
  [...new Set(String(value || "").split(/\n|,/).map((item) => item.trim()).filter(Boolean))];
const dateInput = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

function prepareCareer(career) {
  const base = freshCareer();
  if (!career) return base;
  return {
    ...base,
    ...career,
    location: { ...base.location, ...(career.location || {}) },
    experience: { ...base.experience, ...(career.experience || {}) },
    compensation: { ...base.compensation, ...(career.compensation || {}) },
    application: {
      ...base.application,
      ...(career.application || {}),
      deadline: dateInput(career.application?.deadline),
    },
    seo: {
      ...base.seo,
      ...(career.seo || {}),
      keywords: (career.seo?.keywords || []).join(", "),
    },
    responsibilities: joinLines(career.responsibilities),
    requirements: joinLines(career.requirements),
    preferredQualifications: joinLines(career.preferredQualifications),
    skills: joinLines(career.skills),
    benefits: joinLines(career.benefits),
  };
}

const TABS = [
  ["basics", "Job basics"],
  ["description", "Description"],
  ["offer", "Location & offer"],
  ["application", "Application & SEO"],
];

function CareerForm({ career, saving, onClose, onSave }) {
  const initialSnapshot = useMemo(() => prepareCareer(career), [career]);
  const [form, setForm] = useState(initialSnapshot);
  const [tab, setTab] = useState("basics");

  const dirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(initialSnapshot),
    [form, initialSnapshot]
  );

  const set = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));

  const setNested = (group, key, value) =>
    setForm((current) => ({
      ...current,
      [group]: { ...current[group], [key]: value },
    }));

  const submit = (event) => {
    if (event) event.preventDefault();
    onSave({
      ...form,
      responsibilities: splitLines(form.responsibilities),
      requirements: splitLines(form.requirements),
      preferredQualifications: splitLines(form.preferredQualifications),
      skills: splitLines(form.skills),
      benefits: splitLines(form.benefits),
      openings: Number(form.openings),
      sortOrder: Number(form.sortOrder),
      experience: {
        ...form.experience,
        minimumYears: Number(form.experience.minimumYears || 0),
        maximumYears:
          form.experience.maximumYears === ""
            ? null
            : Number(form.experience.maximumYears),
      },
      compensation: {
        ...form.compensation,
        minimum:
          form.compensation.minimum === "" ? null : Number(form.compensation.minimum),
        maximum:
          form.compensation.maximum === "" ? null : Number(form.compensation.maximum),
      },
      seo: { ...form.seo, keywords: splitLines(form.seo.keywords) },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211F]/40 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="career-modal-title"
    >
      <form
        onSubmit={submit}
        className="flex h-full max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]"
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-[#E4E7E5] px-5 py-3.5 sm:px-6">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#5C6865]">
              Recruitment CMS
            </p>
            <h2
              id="career-modal-title"
              className="mt-0.5 text-[16px] font-semibold text-[#17211F]"
            >
              {career?._id ? `Edit: ${career.jobTitle}` : "Create career opening"}
            </h2>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Close career form"
            className="h-8 w-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </header>

        <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-[#E4E7E5] bg-[#F7F8F7] px-4 py-2 sm:px-6">
          {TABS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setTab(value)}
              className={`shrink-0 rounded-[6px] border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                tab === value
                  ? "border-[#0F5E63]/20 bg-[#EBF4F4] text-[#0F5E63]"
                  : "border-transparent text-[#5C6865] hover:bg-[#FFFFFF] hover:text-[#17211F]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {tab === "basics" ? (
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Job title" required>
                <Input
                  value={form.jobTitle}
                  onChange={(event) => set("jobTitle", event.target.value)}
                  required
                  minLength={3}
                  maxLength={120}
                />
              </Field>
              <Field label="URL slug" hint="Generated when empty">
                <Input
                  value={form.slug}
                  onChange={(event) => set("slug", event.target.value)}
                  placeholder="senior-mern-developer"
                />
              </Field>
              <Field label="Department" required>
                <Input
                  value={form.department}
                  onChange={(event) => set("department", event.target.value)}
                  required
                />
              </Field>
              <Field label="Open positions" required>
                <Input
                  type="number"
                  min="1"
                  value={form.openings}
                  onChange={(event) => set("openings", event.target.value)}
                  required
                />
              </Field>
              <Field label="Employment type">
                <Select
                  value={form.employmentType}
                  onChange={(event) => set("employmentType", event.target.value)}
                >
                  {EMPLOYMENT_TYPES.map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Workplace type">
                <Select
                  value={form.workplaceType}
                  onChange={(event) => set("workplaceType", event.target.value)}
                >
                  {WORKPLACE_TYPES.map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Status">
                <Select
                  value={form.status}
                  onChange={(event) => set("status", event.target.value)}
                >
                  {STATUSES.map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Display order">
                <Input
                  type="number"
                  min="0"
                  value={form.sortOrder}
                  onChange={(event) => set("sortOrder", event.target.value)}
                />
              </Field>
              <Field
                label="Short summary"
                hint={`${form.summary.length}/500`}
                className="md:col-span-2"
                required
              >
                <Textarea
                  rows={3}
                  value={form.summary}
                  onChange={(event) => set("summary", event.target.value)}
                  minLength={20}
                  maxLength={500}
                  required
                />
              </Field>
              <label className="flex items-center gap-2.5 rounded-[6px] border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-[13px] font-medium text-[#9A5209] md:col-span-2">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(event) => set("isFeatured", event.target.checked)}
                  className="h-4 w-4 rounded border-[#CFD5D2] accent-[#0F5E63]"
                />
                <Star className="h-4 w-4" /> Feature this opening
              </label>
            </div>
          ) : null}

          {tab === "description" ? (
            <div className="space-y-5">
              <Field
                label="Full job description"
                hint={`${form.content.length}/50000`}
                required
              >
                <Textarea
                  rows={8}
                  value={form.content}
                  onChange={(event) => set("content", event.target.value)}
                  minLength={100}
                  required
                  placeholder="Describe the role, team, impact, and day-to-day work."
                />
              </Field>
              <div className="grid gap-4 md:grid-cols-2">
                {[
                  ["responsibilities", "Responsibilities"],
                  ["requirements", "Required qualifications"],
                  ["preferredQualifications", "Preferred qualifications"],
                  ["skills", "Skills"],
                  ["benefits", "Benefits"],
                ].map(([key, label]) => (
                  <Field
                    key={key}
                    label={label}
                    hint="One item per line"
                    className={key === "benefits" ? "md:col-span-2" : ""}
                  >
                    <Textarea
                      rows={5}
                      value={form[key]}
                      onChange={(event) => set(key, event.target.value)}
                    />
                  </Field>
                ))}
              </div>
            </div>
          ) : null}

          {tab === "offer" ? (
            <div className="space-y-6">
              <section>
                <h3 className="mb-3 text-[13px] font-semibold text-[#17211F]">
                  Location
                </h3>
                <div className="grid gap-4 md:grid-cols-2">
                  {[
                    ["country", "Country"],
                    ["state", "State"],
                    ["city", "City"],
                    ["postalCode", "Postal code"],
                    ["address", "Office address"],
                  ].map(([key, label]) => (
                    <Field
                      key={key}
                      label={label}
                      className={key === "address" ? "md:col-span-2" : ""}
                    >
                      <Input
                        value={form.location[key]}
                        onChange={(event) =>
                          setNested("location", key, event.target.value)
                        }
                      />
                    </Field>
                  ))}
                </div>
              </section>

              <section className="border-t border-[#E4E7E5] pt-5">
                <h3 className="mb-3 text-[13px] font-semibold text-[#17211F]">
                  Experience
                </h3>
                <div className="grid gap-4 md:grid-cols-3">
                  <Field label="Level">
                    <Select
                      value={form.experience.level}
                      onChange={(event) =>
                        setNested("experience", "level", event.target.value)
                      }
                    >
                      {EXPERIENCE_LEVELS.map((value) => (
                        <option key={value}>{value}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Minimum years">
                    <Input
                      type="number"
                      min="0"
                      max="50"
                      value={form.experience.minimumYears}
                      onChange={(event) =>
                        setNested("experience", "minimumYears", event.target.value)
                      }
                    />
                  </Field>
                  <Field label="Maximum years">
                    <Input
                      type="number"
                      min="0"
                      max="50"
                      value={form.experience.maximumYears}
                      onChange={(event) =>
                        setNested("experience", "maximumYears", event.target.value)
                      }
                    />
                  </Field>
                </div>
              </section>

              <section className="border-t border-[#E4E7E5] pt-5">
                <h3 className="mb-3 text-[13px] font-semibold text-[#17211F]">
                  Compensation
                </h3>
                <div className="grid gap-4 md:grid-cols-3">
                  <Field label="Minimum">
                    <Input
                      type="number"
                      min="0"
                      value={form.compensation.minimum}
                      onChange={(event) =>
                        setNested("compensation", "minimum", event.target.value)
                      }
                    />
                  </Field>
                  <Field label="Maximum">
                    <Input
                      type="number"
                      min="0"
                      value={form.compensation.maximum}
                      onChange={(event) =>
                        setNested("compensation", "maximum", event.target.value)
                      }
                    />
                  </Field>
                  <Field label="Currency">
                    <Input
                      maxLength={3}
                      value={form.compensation.currency}
                      onChange={(event) =>
                        setNested(
                          "compensation",
                          "currency",
                          event.target.value.toUpperCase()
                        )
                      }
                    />
                  </Field>
                  <Field label="Pay period">
                    <Select
                      value={form.compensation.period}
                      onChange={(event) =>
                        setNested("compensation", "period", event.target.value)
                      }
                    >
                      {["hour", "day", "month", "year", "project"].map(
                        (value) => (
                          <option key={value}>{value}</option>
                        )
                      )}
                    </Select>
                  </Field>
                  <Field label="Notes" className="md:col-span-2">
                    <Input
                      value={form.compensation.notes}
                      onChange={(event) =>
                        setNested("compensation", "notes", event.target.value)
                      }
                    />
                  </Field>
                  <label className="flex items-center gap-2.5 rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] px-3.5 py-2.5 text-[13px] font-medium text-[#17211F] md:col-span-3">
                    <input
                      type="checkbox"
                      checked={form.compensation.isDisclosed}
                      onChange={(event) =>
                        setNested(
                          "compensation",
                          "isDisclosed",
                          event.target.checked
                        )
                      }
                      className="h-4 w-4 rounded border-[#CFD5D2] accent-[#0F5E63]"
                    />
                    Show compensation publicly
                  </label>
                </div>
              </section>
            </div>
          ) : null}

          {tab === "application" ? (
            <div className="space-y-6">
              <section>
                <h3 className="mb-3 text-[13px] font-semibold text-[#17211F]">
                  Application destination
                </h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Application email">
                    <Input
                      type="email"
                      value={form.application.email}
                      onChange={(event) =>
                        setNested("application", "email", event.target.value)
                      }
                      placeholder="careers@kraviona.com"
                    />
                  </Field>
                  <Field label="External application URL">
                    <Input
                      type="url"
                      value={form.application.url}
                      onChange={(event) =>
                        setNested("application", "url", event.target.value)
                      }
                    />
                  </Field>
                  <Field label="Deadline">
                    <Input
                      type="date"
                      value={form.application.deadline}
                      onChange={(event) =>
                        setNested("application", "deadline", event.target.value)
                      }
                    />
                  </Field>
                  <Field label="Instructions" className="md:col-span-2">
                    <Textarea
                      rows={4}
                      value={form.application.instructions}
                      onChange={(event) =>
                        setNested(
                          "application",
                          "instructions",
                          event.target.value
                        )
                      }
                    />
                  </Field>
                </div>
                <p className="mt-2 text-[12px] text-[#5C6865]">
                  Published openings require an application email or URL.
                </p>
              </section>

              <section className="border-t border-[#E4E7E5] pt-5">
                <h3 className="mb-3 text-[13px] font-semibold text-[#17211F]">
                  Search metadata
                </h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Meta title">
                    <Input
                      maxLength={70}
                      value={form.seo.metaTitle}
                      onChange={(event) =>
                        setNested("seo", "metaTitle", event.target.value)
                      }
                    />
                  </Field>
                  <Field label="Canonical URL">
                    <Input
                      type="url"
                      value={form.seo.canonicalUrl}
                      onChange={(event) =>
                        setNested("seo", "canonicalUrl", event.target.value)
                      }
                    />
                  </Field>
                  <Field label="Meta description" className="md:col-span-2">
                    <Textarea
                      rows={3}
                      maxLength={170}
                      value={form.seo.metaDescription}
                      onChange={(event) =>
                        setNested("seo", "metaDescription", event.target.value)
                      }
                    />
                  </Field>
                  <Field
                    label="Keywords"
                    hint="Comma separated"
                    className="md:col-span-2"
                  >
                    <Input
                      value={form.seo.keywords}
                      onChange={(event) =>
                        setNested("seo", "keywords", event.target.value)
                      }
                    />
                  </Field>
                  <label className="flex items-center gap-2.5 rounded-[6px] border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-[13px] font-medium text-[#9A5209] md:col-span-2">
                    <input
                      type="checkbox"
                      checked={form.seo.noIndex}
                      onChange={(event) =>
                        setNested("seo", "noIndex", event.target.checked)
                      }
                      className="h-4 w-4 rounded border-[#CFD5D2] accent-[#0F5E63]"
                    />
                    Prevent search engine indexing
                  </label>
                </div>
              </section>
            </div>
          ) : null}
        </div>

        <StickySaveBar
          dirty={dirty || !career?._id}
          saving={saving}
          onSave={submit}
          onCancel={onClose}
          saveLabel="Save opening"
          cancelLabel="Cancel"
          dirtyLabel={career?._id ? "Unsaved changes" : "New career opening"}
          cleanLabel="No changes"
          className="border-t border-[#E4E7E5] rounded-none"
        />
      </form>
    </div>
  );
}
export default function CareersAdminPage() {
  const [careers, setCareers] = useState([]);
  const [counts, setCounts] = useState({});
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (status !== "all") params.set("status", status);
      if (search.trim()) params.set("search", search.trim());
      const result = await apiRequest(`/admin/careers?${params}`);
      setCareers(result.data || []);
      setCounts(result.counts || {});
      setPagination(
        result.pagination || { page, limit: 20, total: 0, totalPages: 0 }
      );
    } catch (requestError) {
      setError(requestError.message || "Unable to load career openings");
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    const timeout = window.setTimeout(load, search ? 300 : 0);
    return () => window.clearTimeout(timeout);
  }, [load, search]);

  const stats = useMemo(
    () => ({
      total: Object.values(counts).reduce(
        (sum, value) => sum + Number(value || 0),
        0
      ),
      live: counts.published || 0,
      drafts: counts.draft || 0,
      closed: (counts.closed || 0) + (counts.archived || 0),
    }),
    [counts]
  );

  const save = async (data) => {
    if (
      data.status === "published" &&
      !data.application.email &&
      !data.application.url
    ) {
      toast.error("Add an application email or URL before publishing.");
      return;
    }
    try {
      setSaving(true);
      const isUpdate = Boolean(editing?._id);
      await apiRequest(
        isUpdate ? `/admin/careers/${editing._id}` : "/admin/careers",
        {
          method: isUpdate ? "PATCH" : "POST",
          body: JSON.stringify(data),
        }
      );
      toast.success(isUpdate ? "Career opening updated" : "Career opening created");
      setEditing(null);
      await load();
    } catch (requestError) {
      toast.error(requestError.message || "Unable to save career opening");
    } finally {
      setSaving(false);
    }
  };

  const confirmRemove = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await apiRequest(`/admin/careers/${deleteTarget._id}`, {
        method: "DELETE",
      });
      toast.success("Career archived");
      setDeleteTarget(null);
      await load();
    } catch (requestError) {
      toast.error(requestError.message || "Unable to archive career");
    } finally {
      setDeleting(false);
    }
  };

  const columns = useMemo(
    () => [
      {
        key: "opening",
        header: "Opening",
        cellClassName: "min-w-[260px]",
        render: (career) => (
          <div>
            <div className="flex items-center gap-2">
              <p className="font-semibold text-[#17211F]">{career.jobTitle}</p>
              {career.isFeatured ? (
                <StatusBadge variant="warning" label="Featured" />
              ) : null}
            </div>
            <p className="mt-0.5 text-[12px] text-[#5C6865] tabular-nums">
              {career.department} · {career.openings} opening
              {career.openings === 1 ? "" : "s"}
            </p>
          </div>
        ),
      },
      {
        key: "setup",
        header: "Work setup",
        render: (career) => (
          <div>
            <p className="text-[13px] font-medium capitalize text-[#17211F]">
              {career.employmentType}
            </p>
            <p className="mt-0.5 inline-flex items-center gap-1 text-[12px] text-[#5C6865]">
              <MapPin className="h-3 w-3 shrink-0" />
              <span>
                {career.workplaceType} ·{" "}
                {career.location?.city || career.location?.country}
              </span>
            </p>
          </div>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: (career) => <StatusBadge status={career.status} dot />,
      },
      {
        key: "deadline",
        header: "Deadline",
        cellClassName: "whitespace-nowrap text-[13px] text-[#5C6865] tabular-nums",
        render: (career) => formatDate(career.application?.deadline, "No deadline"),
      },
      {
        key: "actions",
        header: "Actions",
        headerClassName: "text-right",
        cellClassName: "text-right whitespace-nowrap",
        render: (career) => (
          <div className="inline-flex items-center gap-1">
            {career.status === "published" ? (
              <a
                href={`${
                  process.env.NEXT_PUBLIC_WEBSITE_URL || "https://kraviona.com"
                }/careers/${career.slug}`}
                target="_blank"
                rel="noreferrer"
                aria-label={`Open public career ${career.jobTitle}`}
                title="Open public career"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#E4E7E5] text-[#5C6865] transition-colors hover:bg-[#F7F8F7] hover:text-[#17211F]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : null}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setEditing(career)}
              aria-label={`Edit ${career.jobTitle}`}
              title="Edit career"
              className="h-8 w-8 p-0"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDeleteTarget(career)}
              aria-label={`Archive ${career.jobTitle}`}
              title="Archive career"
              className="h-8 w-8 p-0 text-[#B91C1C] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    []
  );

  return (
    <Frame>
      <PageHeader
        title="Career Openings"
        description="Create, publish, pause, and archive open roles shown on the public careers page."
        meta={`${stats.total} total`}
        actions={
          <>
            <Button type="button" variant="secondary" size="md" onClick={load}>
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => setEditing(freshCareer())}
            >
              <Plus className="h-4 w-4" />
              Add opening
            </Button>
          </>
        }
      />

      <div className="mx-auto max-w-[1440px] space-y-5 p-4 sm:p-6">
        <div className="overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
          <div className="grid grid-cols-2 divide-y divide-[#E4E7E5] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            {[
              ["Total", stats.total, "All openings"],
              ["Published", stats.live, "Visible on website"],
              ["Drafts", stats.drafts, "In preparation"],
              ["Closed / Archived", stats.closed, "Inactive roles"],
            ].map(([label, value, sub]) => (
              <div key={label} className="px-4 py-3.5">
                <div className="text-[11px] font-medium text-[#5C6865]">
                  {label}
                </div>
                <div className="mt-1 text-[22px] font-semibold text-[#17211F] tabular-nums">
                  {value}
                </div>
                <div className="mt-0.5 text-[11px] text-[#76827F]">{sub}</div>
              </div>
            ))}
          </div>
        </div>

        <Panel
          title="Open roles"
          meta={`${pagination.total || 0} matching`}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#76827F]" />
                <Input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search title, department, skill..."
                  className="pl-9"
                />
              </div>
              <Select
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
                className="w-auto min-w-[140px]"
              >
                <option value="all">All statuses</option>
                {STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Select>
            </div>
          }
          bodyClassName="p-0"
        >
          <DataTable
            columns={columns}
            rows={careers}
            loading={loading}
            error={error}
            onRetry={load}
            stickyFirst
            stickyLast
            className="border-0 rounded-none"
            pagination={{
              page: pagination.page || page,
              totalPages: pagination.totalPages || 1,
              total: pagination.total || 0,
              limit: pagination.limit || 20,
              itemLabel: "career openings",
              onPageChange: setPage,
            }}
            emptyProps={{
              icon: BriefcaseBusiness,
              title: "No career openings found",
              description: "Create the first opening or adjust the current filters.",
              action: (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => setEditing(freshCareer())}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add opening
                </Button>
              ),
            }}
          />
        </Panel>

        {editing ? (
          <CareerForm
            key={editing._id || "new"}
            career={editing}
            saving={saving}
            onClose={() => setEditing(null)}
            onSave={save}
          />
        ) : null}

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="Archive career opening"
          description={`"${deleteTarget?.jobTitle}" will be removed from the public website.`}
          confirmLabel="Archive"
          variant="danger"
          loading={deleting}
          onConfirm={confirmRemove}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    </Frame>
  );
}