"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Edit3,
  FileText,
  Globe2,
  Layers3,
  Plus,
  RefreshCw,
  SearchCheck,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "react-toastify";
import Frame from "@/components/admin/Frame/Frame";
import { apiRequest } from "@/components/admin/api";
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

const CATEGORIES = [
  "Web Development",
  "Backend & Architecture",
  "Performance & AI",
  "Branding & Marketing",
  "Marketplace & Seller",
];

const freshService = () => ({
  title: "",
  slug: "",
  category: "IT & Technology Services",
  description: "",
  features: [],
  hero: {
    eyebrow: "Professional Service",
    title: "",
    highlight: "Services",
    description: "",
  },
  intro: "",
  outcomes: [{ title: "", description: "" }],
  trustPoints: [],
  deliverables: [],
  idealFor: [],
  successMetrics: [],
  process: [{ title: "Discovery & planning", description: "" }],
  techStack: [],
  faqs: [{ question: "", answer: "" }],
  cta: {
    title: "",
    description: "",
    label: "Discuss Your Project",
    href: "/admin/contact",
  },
  seo: {
    metaTitle: "",
    metaDescription: "",
    primaryKeyword: "",
    secondaryKeywords: [],
    searchIntent: "Commercial / Transactional",
    h1: "",
    canonicalUrl: "",
    robotsMeta: "index, follow",
    ogTitle: "",
    ogDescription: "",
    ogImage: "/og-web-development.jpg",
    noIndex: false,
    keywords: [],
  },
  status: "published",
  expert: {
    name: "",
    jobTitle: "",
    bio: "",
    image: "",
    email: "",
    phone: "",
    whatsapp: "",
    linkedin: "",
    companyLinkedin: "",
    twitter: "",
    facebook: "",
    website: "",
    address: "",
    availability: "",
    consultation: "",
    responseTime: "",
    expertise: [],
    credentials: [],
  },
  order: 0,
  isFeatured: false,
  isActive: true,
});

const asArray = (value) => (Array.isArray(value) ? value : []);

const prepareService = (service) => {
  const base = freshService();
  if (!service) return base;
  return {
    ...base,
    ...service,
    features: asArray(service.features),
    hero: { ...base.hero, ...(service.hero || {}) },
    outcomes: asArray(service.outcomes).length ? service.outcomes : base.outcomes,
    trustPoints: asArray(service.trustPoints),
    deliverables: asArray(service.deliverables),
    idealFor: asArray(service.idealFor),
    successMetrics: asArray(service.successMetrics),
    process: asArray(service.process).length ? service.process : base.process,
    techStack: asArray(service.techStack),
    faqs: asArray(service.faqs).length ? service.faqs : base.faqs,
    cta: { ...base.cta, ...(service.cta || {}) },
    seo: {
      ...base.seo,
      ...(service.seo || {}),
      keywords: asArray(service.seo?.keywords),
    },
    expert: {
      ...base.expert,
      ...(service.expert || {}),
      expertise: asArray(service.expert?.expertise),
      credentials: asArray(service.expert?.credentials),
    },
  };
};

function LinesEditor({ label, value, onChange, placeholder, hint = "One item per line" }) {
  return (
    <Field label={label} hint={hint}>
      <Textarea
        rows={4}
        value={asArray(value).join("\n")}
        placeholder={placeholder}
        onChange={(event) =>
          onChange(
            event.target.value
              .split("\n")
              .map((item) => item.trim())
              .filter(Boolean)
          )
        }
      />
    </Field>
  );
}

function ItemEditor({
  label,
  items,
  onChange,
  titleLabel = "Title",
  descriptionLabel = "Description",
  addLabel = "Add item",
}) {
  const update = (index, key, value) =>
    onChange(
      items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [key]: value } : item
      )
    );
  const remove = (index) =>
    onChange(items.filter((_, itemIndex) => itemIndex !== index));

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <p className="text-[12px] font-medium text-[#17211F]">{label}</p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => onChange([...items, { title: "", description: "" }])}
        >
          <Plus className="h-3.5 w-3.5" />
          {addLabel}
        </Button>
      </div>
      <div className="space-y-2.5">
        {items.map((item, index) => (
          <div
            key={index}
            className="grid gap-2 rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-3 md:grid-cols-[1fr_1.6fr_auto]"
          >
            <Input
              value={item.title || ""}
              placeholder={titleLabel}
              onChange={(event) => update(index, "title", event.target.value)}
            />
            <Textarea
              rows={2}
              value={item.description || ""}
              placeholder={descriptionLabel}
              onChange={(event) =>
                update(index, "description", event.target.value)
              }
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`Remove ${label} item`}
              onClick={() => remove(index)}
              className="h-8 w-8 p-0 text-[#B91C1C] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

function FaqEditor({ items, onChange }) {
  const update = (index, key, value) =>
    onChange(
      items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [key]: value } : item
      )
    );
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <p className="text-[12px] font-medium text-[#17211F]">
          Frequently asked questions
        </p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => onChange([...items, { question: "", answer: "" }])}
        >
          <Plus className="h-3.5 w-3.5" />
          Add FAQ
        </Button>
      </div>
      <div className="space-y-2.5">
        {items.map((faq, index) => (
          <div
            key={index}
            className="space-y-2 rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-3"
          >
            <div className="flex gap-2">
              <Input
                value={faq.question || ""}
                placeholder="Question"
                onChange={(event) =>
                  update(index, "question", event.target.value)
                }
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label="Remove FAQ"
                onClick={() =>
                  onChange(items.filter((_, itemIndex) => itemIndex !== index))
                }
                className="h-9 w-9 p-0 text-[#B91C1C] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
            <Textarea
              rows={2}
              value={faq.answer || ""}
              placeholder="Detailed answer"
              onChange={(event) => update(index, "answer", event.target.value)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

const TABS = [
  ["basics", Layers3, "Basics"],
  ["content", FileText, "Page content"],
  ["process", CheckCircle2, "Process & FAQs"],
  ["seo", SearchCheck, "SEO & CTA"],
  ["expert", UserRound, "Expert"],
];
function ServiceForm({ service, saving, onClose, onSave }) {
  const initialSnapshot = useMemo(() => prepareService(service), [service]);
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
    onSave(form);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211F]/40 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-modal-title"
    >
      <form
        onSubmit={submit}
        className="flex h-full max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]"
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-[#E4E7E5] px-5 py-3.5 sm:px-6">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#5C6865]">
              Service Builder
            </p>
            <h2
              id="service-modal-title"
              className="mt-0.5 text-[16px] font-semibold text-[#17211F]"
            >
              {service?._id ? `Edit: ${service.title}` : "Create service page"}
            </h2>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Close service form"
            className="h-8 w-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </header>

        <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-[#E4E7E5] bg-[#F7F8F7] px-4 py-2 sm:px-6">
          {TABS.map(([value, Icon, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setTab(value)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-[6px] border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                tab === value
                  ? "border-[#0F5E63]/20 bg-[#EBF4F4] text-[#0F5E63]"
                  : "border-transparent text-[#5C6865] hover:bg-[#FFFFFF] hover:text-[#17211F]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {tab === "basics" ? (
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Service Title" required>
                <Input
                  value={form.title}
                  onChange={(event) => set("title", event.target.value)}
                  placeholder="MERN Stack Development"
                  required
                />
              </Field>
              <Field label="URL Slug" hint="Auto-generated when empty">
                <Input
                  value={form.slug}
                  onChange={(event) => set("slug", event.target.value)}
                  placeholder="mern-stack-development"
                />
              </Field>
              <Field label="Category">
                <input
                  list="service-categories"
                  value={form.category}
                  onChange={(event) => set("category", event.target.value)}
                  className="h-9 w-full rounded-[6px] border border-[#E4E7E5] bg-[#FFFFFF] px-3 text-[13px] text-[#17211F] outline-none focus:border-[#0F5E63] focus:ring-2 focus:ring-[#0F5E63]/15"
                />
                <datalist id="service-categories">
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category} />
                  ))}
                </datalist>
              </Field>
              <Field label="Display Order">
                <Input
                  type="number"
                  min="0"
                  value={form.order}
                  onChange={(event) => set("order", Number(event.target.value))}
                />
              </Field>
              <Field label="Card Description" className="md:col-span-2" required>
                <Textarea
                  rows={3}
                  value={form.description}
                  onChange={(event) => set("description", event.target.value)}
                  placeholder="Short description shown on service cards and used as a fallback."
                  required
                />
              </Field>
              <LinesEditor
                label="Card Features"
                value={form.features}
                onChange={(value) => set("features", value)}
                placeholder={"React frontend\nNode.js API\nMongoDB database"}
              />
              <LinesEditor
                label="Technology Stack"
                value={form.techStack}
                onChange={(value) => set("techStack", value)}
                placeholder={"React.js\nNext.js\nNode.js\nMongoDB"}
              />
              <div className="grid gap-3 rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-3.5 sm:grid-cols-2 md:col-span-2">
                <label className="flex items-center gap-2.5 text-[13px] font-medium text-[#17211F]">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(event) => set("isActive", event.target.checked)}
                    className="h-4 w-4 rounded border-[#CFD5D2] accent-[#0F5E63]"
                  />
                  Show on website
                </label>
                <label className="flex items-center gap-2.5 text-[13px] font-medium text-[#17211F]">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(event) => set("isFeatured", event.target.checked)}
                    className="h-4 w-4 rounded border-[#CFD5D2] accent-[#0F5E63]"
                  />
                  Feature on services grid
                </label>
              </div>
            </div>
          ) : null}

          {tab === "content" ? (
            <div className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Hero Eyebrow">
                  <Input
                    value={form.hero.eyebrow}
                    onChange={(event) =>
                      setNested("hero", "eyebrow", event.target.value)
                    }
                  />
                </Field>
                <Field label="Hero Highlighted Text">
                  <Input
                    value={form.hero.highlight}
                    onChange={(event) =>
                      setNested("hero", "highlight", event.target.value)
                    }
                  />
                </Field>
                <Field label="Hero Title" className="md:col-span-2">
                  <Input
                    value={form.hero.title}
                    onChange={(event) =>
                      setNested("hero", "title", event.target.value)
                    }
                    placeholder={form.title || "Hero heading"}
                  />
                </Field>
                <Field label="Hero Description" className="md:col-span-2">
                  <Textarea
                    rows={3}
                    value={form.hero.description}
                    onChange={(event) =>
                      setNested("hero", "description", event.target.value)
                    }
                  />
                </Field>
                <Field label="Service Introduction" className="md:col-span-2">
                  <Textarea
                    rows={4}
                    value={form.intro}
                    onChange={(event) => set("intro", event.target.value)}
                  />
                </Field>
              </div>
              <ItemEditor
                label="Outcomes"
                items={form.outcomes}
                onChange={(value) => set("outcomes", value)}
                addLabel="Add outcome"
              />
              <ItemEditor
                label="Trust Points"
                items={form.trustPoints}
                onChange={(value) => set("trustPoints", value)}
                addLabel="Add trust point"
              />
              <div className="grid gap-4 md:grid-cols-3">
                <LinesEditor
                  label="Deliverables"
                  value={form.deliverables}
                  onChange={(value) => set("deliverables", value)}
                />
                <LinesEditor
                  label="Best Fit For"
                  value={form.idealFor}
                  onChange={(value) => set("idealFor", value)}
                />
                <LinesEditor
                  label="Success Metrics"
                  value={form.successMetrics}
                  onChange={(value) => set("successMetrics", value)}
                />
              </div>
            </div>
          ) : null}

          {tab === "process" ? (
            <div className="space-y-6">
              <ItemEditor
                label="Work Process"
                items={form.process}
                onChange={(value) => set("process", value)}
                addLabel="Add step"
              />
              <FaqEditor
                items={form.faqs}
                onChange={(value) => set("faqs", value)}
              />
            </div>
          ) : null}
          {tab === "seo" ? (
            <div className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Primary Commercial Keyword" hint="Unique to this service page">
                  <Input
                    value={form.seo.primaryKeyword || ""}
                    onChange={(event) => setNested("seo", "primaryKeyword", event.target.value)}
                    placeholder="e.g. MERN Stack Development Company"
                  />
                </Field>
                <Field label="On-Page H1 Heading">
                  <Input
                    value={form.seo.h1 || ""}
                    onChange={(event) => setNested("seo", "h1", event.target.value)}
                    placeholder="e.g. Enterprise MERN Stack Development for Scale"
                  />
                </Field>
                <Field label="Meta Title" hint={`${(form.seo.metaTitle || "").length} / 60 chars`}>
                  <Input
                    value={form.seo.metaTitle || ""}
                    onChange={(event) => setNested("seo", "metaTitle", event.target.value)}
                  />
                </Field>
                <Field label="Canonical URL">
                  <Input
                    value={form.seo.canonicalUrl || ""}
                    onChange={(event) => setNested("seo", "canonicalUrl", event.target.value)}
                    placeholder="Leave blank for automatic canonical"
                  />
                </Field>
                <Field label="Meta Description" className="md:col-span-2" hint={`${(form.seo.metaDescription || "").length} / 160 chars`}>
                  <Textarea
                    rows={3}
                    value={form.seo.metaDescription || ""}
                    onChange={(event) => setNested("seo", "metaDescription", event.target.value)}
                  />
                </Field>
                <Field label="Open Graph Image">
                  <Input
                    value={form.seo.ogImage || ""}
                    onChange={(event) => setNested("seo", "ogImage", event.target.value)}
                    placeholder="/og-web-development.jpg"
                  />
                </Field>
                <Field label="Publication Status">
                  <Select value={form.status || "published"} onChange={(event) => set("status", event.target.value)}>
                    <option value="published">Published (Live &amp; Indexed)</option>
                    <option value="draft">Draft (Hidden from public)</option>
                  </Select>
                </Field>
                <div className="md:col-span-2">
                  <LinesEditor
                    label="Secondary & Semantic Keywords"
                    value={form.seo.secondaryKeywords || form.seo.keywords}
                    onChange={(value) => {
                      setNested("seo", "secondaryKeywords", value);
                      setNested("seo", "keywords", value);
                    }}
                  />
                </div>
                <label className="flex items-center gap-2.5 rounded-[6px] border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-[13px] font-medium text-[#9A5209] md:col-span-2">
                  <input
                    type="checkbox"
                    checked={form.seo.noIndex}
                    onChange={(event) => setNested("seo", "noIndex", event.target.checked)}
                    className="h-4 w-4 rounded border-[#CFD5D2] accent-[#0F5E63]"
                  />
                  Prevent search engines from indexing this service (noindex)
                </label>
              </div>
              <div className="border-t border-[#E4E7E5] pt-5">
                <h3 className="mb-3 text-[13px] font-semibold text-[#17211F]">Bottom Call to Action</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="CTA Title">
                    <Input value={form.cta.title} onChange={(event) => setNested("cta", "title", event.target.value)} />
                  </Field>
                  <Field label="Button Label">
                    <Input value={form.cta.label} onChange={(event) => setNested("cta", "label", event.target.value)} />
                  </Field>
                  <Field label="CTA Description" className="md:col-span-2">
                    <Textarea rows={3} value={form.cta.description} onChange={(event) => setNested("cta", "description", event.target.value)} />
                  </Field>
                  <Field label="Button Link">
                    <Input value={form.cta.href} onChange={(event) => setNested("cta", "href", event.target.value)} />
                  </Field>
                </div>
              </div>
            </div>
          ) : null}

          {tab === "expert" ? (
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Expert Name">
                <Input value={form.expert.name} onChange={(event) => setNested("expert", "name", event.target.value)} placeholder="Leave blank to use company default" />
              </Field>
              <Field label="Job Title">
                <Input value={form.expert.jobTitle} onChange={(event) => setNested("expert", "jobTitle", event.target.value)} />
              </Field>
              <Field label="Expert Image">
                <Input value={form.expert.image} onChange={(event) => setNested("expert", "image", event.target.value)} />
              </Field>
              <Field label="Email">
                <Input type="email" value={form.expert.email} onChange={(event) => setNested("expert", "email", event.target.value)} />
              </Field>
              <Field label="Phone">
                <Input value={form.expert.phone} onChange={(event) => setNested("expert", "phone", event.target.value)} />
              </Field>
              <Field label="WhatsApp Link">
                <Input value={form.expert.whatsapp} onChange={(event) => setNested("expert", "whatsapp", event.target.value)} />
              </Field>
              <Field label="Personal LinkedIn">
                <Input value={form.expert.linkedin} onChange={(event) => setNested("expert", "linkedin", event.target.value)} />
              </Field>
              <Field label="Company LinkedIn">
                <Input value={form.expert.companyLinkedin} onChange={(event) => setNested("expert", "companyLinkedin", event.target.value)} />
              </Field>
              <Field label="Twitter / X Link">
                <Input value={form.expert.twitter} onChange={(event) => setNested("expert", "twitter", event.target.value)} />
              </Field>
              <Field label="Facebook Link">
                <Input value={form.expert.facebook} onChange={(event) => setNested("expert", "facebook", event.target.value)} />
              </Field>
              <Field label="Website">
                <Input value={form.expert.website} onChange={(event) => setNested("expert", "website", event.target.value)} />
              </Field>
              <Field label="Address">
                <Input value={form.expert.address} onChange={(event) => setNested("expert", "address", event.target.value)} />
              </Field>
              <Field label="Availability">
                <Input value={form.expert.availability} onChange={(event) => setNested("expert", "availability", event.target.value)} />
              </Field>
              <Field label="Consultation Offer">
                <Input value={form.expert.consultation} onChange={(event) => setNested("expert", "consultation", event.target.value)} />
              </Field>
              <Field label="Response Time">
                <Input value={form.expert.responseTime} onChange={(event) => setNested("expert", "responseTime", event.target.value)} />
              </Field>
              <Field label="Expert Bio" className="md:col-span-2">
                <Textarea rows={4} value={form.expert.bio} onChange={(event) => setNested("expert", "bio", event.target.value)} />
              </Field>
              <LinesEditor label="Expertise" value={form.expert.expertise} onChange={(value) => setNested("expert", "expertise", value)} />
              <LinesEditor label="Credentials / Trust Signals" value={form.expert.credentials} onChange={(value) => setNested("expert", "credentials", value)} />
            </div>
          ) : null}
        </div>

        <StickySaveBar
          dirty={dirty || !service?._id}
          saving={saving}
          onSave={submit}
          onCancel={onClose}
          saveLabel="Save complete service"
          cancelLabel="Cancel"
          dirtyLabel={service?._id ? "Unsaved changes" : "New service page"}
          cleanLabel="No changes"
          className="border-t border-[#E4E7E5] rounded-none"
        />
      </form>
    </div>
  );
}

export default function ServicesPage() {
  const [services, setServices] = useState([]);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedConfirmOpen, setSeedConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [indexability, setIndexability] = useState("all");
  const [indexabilityCounts, setIndexabilityCounts] = useState({ noIndex: 0, indexed: 0 });

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams();
      if (indexability !== "all") params.set("indexability", indexability);
      const result = await apiRequest(`/admin/services${params.size ? `?${params.toString()}` : ""}`);
      setServices(result.data || []);
      setIndexabilityCounts(result.indexabilityCounts || { noIndex: 0, indexed: 0 });
    } catch (err) {
      setError(err.message || "Unable to load services");
    } finally {
      setLoading(false);
    }
  }, [indexability]);

  useEffect(() => {
    const timeout = window.setTimeout(load, 0);
    return () => window.clearTimeout(timeout);
  }, [load]);

  const stats = useMemo(
    () => ({
      total: services.length,
      active: services.filter((item) => item.isActive).length,
      complete: services.filter((item) => item.outcomes?.length && item.process?.length && item.faqs?.length).length,
    }),
    [services]
  );

  const confirmSeedAll = async () => {
    try {
      setSeeding(true);
      const res = await apiRequest("/admin/services/seed", { method: "POST" });
      setSeedConfirmOpen(false);
      await load();
      toast.success(res.message || "All 25 services synced in database");
    } catch (err) {
      toast.error(err.message || "Unable to seed services");
    } finally {
      setSeeding(false);
    }
  };

  const save = async (data) => {
    if (!data.title || !data.description) {
      toast.error("Enter a service title and card description before saving.");
      return;
    }
    try {
      setSaving(true);
      const endpoint = editing?._id ? `/admin/services/${editing._id}` : "/admin/services";
      await apiRequest(endpoint, { method: editing?._id ? "PATCH" : "POST", body: JSON.stringify(data) });
      toast.success(editing?._id ? "Service updated" : "Service created");
      setEditing(null);
      await load();
    } catch (err) {
      const message = err.message || "Unable to save service";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const confirmRemove = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await apiRequest(`/admin/services/${deleteTarget._id}`, { method: "DELETE" });
      toast.success("Service deleted");
      setDeleteTarget(null);
      await load();
    } catch (err) {
      const message = err.message || "Unable to delete service";
      setError(message);
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  };

  const columns = useMemo(
    () => [
      {
        key: "service",
        header: "Service",
        cellClassName: "min-w-[260px]",
        render: (service) => (
          <div>
            <p className="font-semibold text-[#17211F]">{service.title}</p>
            <p className="mt-0.5 font-mono text-[11px] text-[#5C6865]">
              /{service.slug} · {service.category || "General"}
            </p>
            <div className="mt-1.5">
              <StatusBadge variant={service.seo?.noIndex ? "danger" : "success"} label={service.seo?.noIndex ? "No index" : "Indexed"} />
            </div>
          </div>
        ),
      },
      {
        key: "content",
        header: "Page content",
        render: (service) => {
          const ready = Boolean(service.outcomes?.length && service.process?.length && service.faqs?.length);
          return (
            <div>
              <StatusBadge variant={ready ? "success" : "warning"} label={ready ? "Full page ready" : "Needs page details"} dot />
              <p className="mt-1 text-[11px] text-[#5C6865] tabular-nums">
                {service.outcomes?.length || 0} outcomes · {service.faqs?.length || 0} FAQs
              </p>
            </div>
          );
        },
      },
      {
        key: "visibility",
        header: "Visibility",
        render: (service) => <StatusBadge variant={service.isActive ? "success" : "neutral"} label={service.isActive ? "Visible" : "Hidden"} dot />,
      },
      {
        key: "actions",
        header: "Actions",
        headerClassName: "text-right",
        cellClassName: "text-right whitespace-nowrap",
        render: (service) => (
          <div className="inline-flex items-center gap-1">
            <a
              href={`${process.env.NEXT_PUBLIC_WEBSITE_URL || "https://kraviona.com"}/services/${service.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#E4E7E5] text-[#5C6865] transition-colors hover:bg-[#F7F8F7] hover:text-[#17211F]"
              aria-label={`Open public service ${service.title}`}
              title="Open public service"
            >
              <Globe2 className="h-3.5 w-3.5" />
            </a>
            <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(service)} aria-label={`Edit ${service.title}`} title="Edit service" className="h-8 w-8 p-0">
              <Edit3 className="h-3.5 w-3.5" />
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setDeleteTarget(service)} aria-label={`Delete ${service.title}`} title="Delete service" className="h-8 w-8 p-0 text-[#B91C1C] hover:bg-[#FEF2F2] hover:text-[#B91C1C]">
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
        title="Services"
        description="Manage service cards, full detail pages, process steps, FAQs, SEO metadata, and expert profiles."
        meta={`${stats.total} services`}
        actions={
          <>
            <Button type="button" variant="secondary" size="md" onClick={load}>
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
            <Button type="button" variant="secondary" size="md" disabled={seeding} onClick={() => setSeedConfirmOpen(true)}>
              <RefreshCw className={`h-3.5 w-3.5 ${seeding ? "animate-spin" : ""}`} />
              {seeding ? "Seeding..." : "Sync 25 services"}
            </Button>
            <Button type="button" variant="primary" size="md" onClick={() => setEditing(freshService())}>
              <Plus className="h-4 w-4" />
              Add service
            </Button>
          </>
        }
      />

      <div className="mx-auto max-w-[1440px] space-y-5 p-4 sm:p-6">
        <div className="overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
          <div className="grid grid-cols-2 divide-y divide-[#E4E7E5] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            {[
              ["Shown", stats.total, "Matching current filter"],
              ["Visible", stats.active, "Live on services page"],
              ["Content ready", stats.complete, "Outcomes, process, FAQs"],
              ["No index", indexabilityCounts.noIndex, "Excluded from search"],
            ].map(([label, value, sub]) => (
              <div key={label} className="px-4 py-3.5">
                <div className="text-[11px] font-medium text-[#5C6865]">{label}</div>
                <div className="mt-1 text-[22px] font-semibold text-[#17211F] tabular-nums">{value}</div>
                <div className="mt-0.5 text-[11px] text-[#76827F]">{sub}</div>
              </div>
            ))}
          </div>
        </div>

        <Panel
          title="Service pages"
          meta={`${indexabilityCounts.indexed} indexed · ${indexabilityCounts.noIndex} no index`}
          actions={
            <Select aria-label="Filter services by search index status" value={indexability} onChange={(event) => setIndexability(event.target.value)} className="w-auto min-w-[160px]">
              <option value="all">All index statuses</option>
              <option value="noindex">No index only</option>
              <option value="indexed">Indexed only</option>
            </Select>
          }
          bodyClassName="p-0"
        >
          <DataTable
            columns={columns}
            rows={services}
            loading={loading}
            error={error}
            onRetry={load}
            stickyFirst
            stickyLast
            className="border-0 rounded-none"
            emptyProps={{
              icon: Layers3,
              title: "No services found",
              description: indexability === "all" ? "Add your first complete service page." : "No service matches this indexability filter.",
              action: indexability === "all" ? <Button type="button" variant="primary" size="sm" onClick={() => setEditing(freshService())}><Plus className="h-3.5 w-3.5" />Add service</Button> : null,
            }}
          />
        </Panel>

        {editing ? <ServiceForm key={editing._id || "new"} service={editing} saving={saving} onClose={() => setEditing(null)} onSave={save} /> : null}

        <ConfirmDialog
          open={seedConfirmOpen}
          title="Sync all 25 services"
          description="Insert or update all 25 official services with FAQs, outcomes, processes, and expert profiles in MongoDB."
          confirmLabel="Sync database"
          variant="primary"
          loading={seeding}
          onConfirm={confirmSeedAll}
          onCancel={() => setSeedConfirmOpen(false)}
        />

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="Delete service"
          description={`"${deleteTarget?.title}" and all of its page content will be permanently removed.`}
          confirmLabel="Delete"
          variant="danger"
          loading={deleting}
          onConfirm={confirmRemove}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    </Frame>
  );
}