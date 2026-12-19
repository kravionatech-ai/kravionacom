"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Edit3,
  ExternalLink,
  Plus,
  Trash2,
  X,
  FileText,
  Layers,
  Settings,
  Eye,
  Code,
  Image as ImageIcon,
  FolderKanban,
} from "lucide-react";
import { toast } from "react-toastify";
import Frame from "@/components/admin/Frame/Frame";
import { apiRequest } from "@/components/admin/api";
import TiptapEditor from "@/components/admin/Blogs/AddBlog/TiptapEditor";
import {
  Button,
  ConfirmDialog,
  DataTable,
  Field,
  Input,
  PageHeader,
  Panel,
  StatusBadge,
  StickySaveBar,
  Textarea,
} from "@/components/admin/ui";

const EMPTY = {
  title: "",
  slug: "",
  category: "",
  client: "",
  duration: "",
  image: "",
  imageAlt: "",
  projectUrl: "",
  githubUrl: "",
  description: "",
  content: "",
  overview: "",
  challenge: "",
  solution: "",
  results: "",
  techStack: "",
  order: 0,
  isActive: true,
  isFeatured: true,
};

function prepareProject(project) {
  if (!project) return EMPTY;
  return {
    ...EMPTY,
    ...project,
    results: Array.isArray(project.results)
      ? project.results.join("\n")
      : project.results || "",
    techStack: Array.isArray(project.techStack)
      ? project.techStack.join(", ")
      : project.techStack || "",
    content: project.content || "",
  };
}

function ProjectForm({ project, saving, onClose, onSave }) {
  const initialSnapshot = useMemo(() => prepareProject(project), [project]);
  const [form, setForm] = useState(initialSnapshot);
  const [activeTab, setActiveTab] = useState("story");

  const dirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(initialSnapshot),
    [form, initialSnapshot]
  );

  const set = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));

  const handleTitleChange = (e) => {
    const val = e.target.value;
    set("title", val);
    if (!project?._id && (!form.slug || form.slug === "")) {
      const generated = val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");
      set("slug", generated);
    }
  };

  const submit = (event) => {
    if (event) event.preventDefault();

    if (!form.title.trim()) {
      toast.error("Please provide a project title.");
      return;
    }

    if (!form.description.trim()) {
      toast.error("Please provide a brief executive summary in Tech & Outcomes.");
      return;
    }

    const payload = {
      ...form,
      title: form.title.trim(),
      slug: form.slug.trim(),
      category: form.category.trim() || "Project",
      client: form.client.trim(),
      duration: form.duration.trim(),
      projectUrl: form.projectUrl.trim(),
      githubUrl: form.githubUrl.trim(),
      image: form.image.trim() || "/images/office/case-study-product.webp",
      imageAlt: form.imageAlt.trim() || `${form.title} case study`,
      description: form.description.trim(),
      content: form.content || "",
      overview: form.overview.trim(),
      challenge: form.challenge.trim(),
      solution: form.solution.trim(),
      results: form.results
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean),
      techStack: form.techStack
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      order: Number(form.order) || 0,
      isActive: Boolean(form.isActive),
      isFeatured: Boolean(form.isFeatured),
    };

    onSave(payload);
  };

  const tabs = [
    ["story", FileText, "Rich Case Study Story"],
    ["general", Layers, "Details & Links"],
    ["highlights", Code, "Tech & Outcomes"],
    ["publish", Settings, "Publishing"],
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211F]/40 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="portfolio-modal-title"
    >
      <div className="flex h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-[8px] border border-[#E4E7E5] bg-[#FFFFFF]">
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-[#E4E7E5] px-5 py-3.5 sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#5C6865]">
                Case Study Studio
              </span>
              {form.slug ? (
                <span className="rounded-[4px] border border-[#E4E7E5] bg-[#F2F4F3] px-2 py-0.5 font-mono text-[11px] text-[#5C6865]">
                  /case-studies/{form.slug}
                </span>
              ) : null}
            </div>
            <h2
              id="portfolio-modal-title"
              className="mt-0.5 truncate text-[16px] font-semibold text-[#17211F]"
            >
              {project?._id ? `Edit: ${form.title || "Project"}` : "Create case study"}
            </h2>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Close dialog"
            className="h-8 w-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </header>

        <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-[#E4E7E5] bg-[#F7F8F7] px-4 py-2 sm:px-6">
          {tabs.map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-[6px] border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                activeTab === id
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
          <form onSubmit={submit} className="space-y-5">
            {activeTab === "story" ? (
              <div className="space-y-5">
                <Panel
                  title="Full case study content (rich text)"
                  meta="Supports headings, lists, images, quotes, and links"
                >
                  <TiptapEditor
                    value={form.content}
                    onChange={(html) => set("content", html)}
                  />
                </Panel>

                <Panel
                  title="Structured fallback sections (optional)"
                  meta="Used if full rich story is empty"
                >
                  <div className="grid gap-4 md:grid-cols-3">
                    <Field label="Overview summary">
                      <Textarea
                        rows={4}
                        value={form.overview}
                        onChange={(e) => set("overview", e.target.value)}
                        placeholder="Brief overview of what was built..."
                      />
                    </Field>
                    <Field label="The challenge">
                      <Textarea
                        rows={4}
                        value={form.challenge}
                        onChange={(e) => set("challenge", e.target.value)}
                        placeholder="Key client obstacles and requirements..."
                      />
                    </Field>
                    <Field label="The solution">
                      <Textarea
                        rows={4}
                        value={form.solution}
                        onChange={(e) => set("solution", e.target.value)}
                        placeholder="Engineering approach and delivery..."
                      />
                    </Field>
                  </div>
                </Panel>
              </div>
            ) : null}
            {activeTab === "general" ? (
              <div className="space-y-5">
                <Panel title="Basic information">
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field label="Project title" required>
                      <Input
                        type="text"
                        value={form.title}
                        onChange={handleTitleChange}
                        placeholder="e.g. Alokworld.in - Community Directory Platform"
                        required
                      />
                    </Field>
                    <Field label="URL slug" required hint={`https://www.kraviona.com/case-studies/${form.slug || "slug"}`}>
                      <Input
                        type="text"
                        value={form.slug}
                        onChange={(e) => set("slug", e.target.value)}
                        placeholder="e.g. alokworld-community-directory"
                        required
                      />
                    </Field>
                    <Field label="Category / industry">
                      <Input
                        type="text"
                        value={form.category}
                        onChange={(e) => set("category", e.target.value)}
                        placeholder="e.g. Community Directory, Web Application"
                      />
                    </Field>
                    <Field label="Client name / organization">
                      <Input
                        type="text"
                        value={form.client}
                        onChange={(e) => set("client", e.target.value)}
                        placeholder="e.g. Akhil Bharatiya Alok Samiti"
                      />
                    </Field>
                    <Field label="Timeline / duration">
                      <Input
                        type="text"
                        value={form.duration}
                        onChange={(e) => set("duration", e.target.value)}
                        placeholder="e.g. 6 Weeks, Q1 2026"
                      />
                    </Field>
                    <Field label="Display order">
                      <Input
                        type="number"
                        value={form.order}
                        onChange={(e) => set("order", e.target.value)}
                        placeholder="0"
                      />
                    </Field>
                  </div>
                </Panel>

                <Panel title="Public links">
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field label="Live project URL" hint="Adds a Visit Live Website link on card and detail page">
                      <Input
                        type="url"
                        value={form.projectUrl}
                        onChange={(e) => set("projectUrl", e.target.value)}
                        placeholder="https://www.alokworld.in"
                      />
                    </Field>
                    <Field label="GitHub / source repository URL">
                      <Input
                        type="url"
                        value={form.githubUrl}
                        onChange={(e) => set("githubUrl", e.target.value)}
                        placeholder="https://github.com/..."
                      />
                    </Field>
                  </div>
                </Panel>

                <Panel title="Featured cover image">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-3">
                      <Field label="Image URL / path">
                        <Input
                          type="text"
                          value={form.image}
                          onChange={(e) => set("image", e.target.value)}
                          placeholder="https://res.cloudinary.com/... or /images/..."
                        />
                      </Field>
                      <Field label="Image alt text (SEO)">
                        <Input
                          type="text"
                          value={form.imageAlt}
                          onChange={(e) => set("imageAlt", e.target.value)}
                          placeholder="e.g. Alokworld.in website homepage showcase"
                        />
                      </Field>
                    </div>

                    <div className="flex flex-col items-center justify-center rounded-[6px] border border-dashed border-[#CFD5D2] bg-[#F7F8F7] p-4">
                      {form.image ? (
                        <div className="relative w-full overflow-hidden rounded-[6px] border border-[#E4E7E5] bg-[#FFFFFF]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={form.image}
                            alt="Cover preview"
                            className="aspect-video w-full object-cover"
                            onError={(e) => {
                              e.currentTarget.src = "/images/office/case-study-product.webp";
                            }}
                          />
                        </div>
                      ) : (
                        <div className="text-center text-[#76827F]">
                          <ImageIcon className="mx-auto mb-2 h-7 w-7 opacity-60" />
                          <span className="text-[12px]">
                            Enter an image URL to see live preview
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </Panel>
              </div>
            ) : null}

            {activeTab === "highlights" ? (
              <div className="space-y-5">
                <Panel title="Executive summary">
                  <Field
                    label="Short description"
                    hint="Displayed on portfolio cards and Google search previews"
                    required
                  >
                    <Textarea
                      rows={3}
                      value={form.description}
                      onChange={(e) => set("description", e.target.value)}
                      placeholder="Crisp 2-3 sentence summary of the project, problem solved, and value delivered..."
                      required
                    />
                  </Field>
                </Panel>

                <Panel title="Technologies used">
                  <Field label="Tech stack" hint="Comma separated">
                    <Input
                      type="text"
                      value={form.techStack}
                      onChange={(e) => set("techStack", e.target.value)}
                      placeholder="Next.js, React.js, Node.js, Express, MongoDB"
                    />
                  </Field>
                  {form.techStack ? (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {form.techStack
                        .split(",")
                        .map((t) => t.trim())
                        .filter(Boolean)
                        .map((tag) => (
                          <span
                            key={tag}
                            className="rounded-[6px] border border-[#0F5E63]/20 bg-[#EBF4F4] px-2 py-0.5 text-[11px] font-medium text-[#0F5E63]"
                          >
                            {tag}
                          </span>
                        ))}
                    </div>
                  ) : null}
                </Panel>

                <Panel title="Key results & deliverables">
                  <Field label="Key outcomes" hint="One per line">
                    <Textarea
                      rows={5}
                      value={form.results}
                      onChange={(e) => set("results", e.target.value)}
                      placeholder={"Community information organized in one platform\nSub-second response times"}
                    />
                  </Field>
                </Panel>
              </div>
            ) : null}

            {activeTab === "publish" ? (
              <Panel title="Visibility & placement">
                <div className="space-y-3">
                  <label className="flex items-start gap-3 rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-3.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => set("isActive", e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-[#CFD5D2] accent-[#0F5E63]"
                    />
                    <div>
                      <div className="text-[13px] font-semibold text-[#17211F]">
                        Show on public website (active)
                      </div>
                      <p className="mt-0.5 text-[12px] text-[#5C6865]">
                        Makes this case study visible on /case-studies, /gallery, and search engines.
                      </p>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 rounded-[6px] border border-[#E4E7E5] bg-[#F7F8F7] p-3.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) => set("isFeatured", e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-[#CFD5D2] accent-[#0F5E63]"
                    />
                    <div>
                      <div className="text-[13px] font-semibold text-[#17211F]">
                        Feature on homepage &amp; portfolio highlights
                      </div>
                      <p className="mt-0.5 text-[12px] text-[#5C6865]">
                        Prioritizes this case study in featured showcases.
                      </p>
                    </div>
                  </label>
                </div>
              </Panel>
            ) : null}
          </form>
        </div>

        <StickySaveBar
          dirty={dirty || !project?._id}
          saving={saving}
          onSave={submit}
          onCancel={onClose}
          saveLabel="Save case study"
          cancelLabel="Cancel"
          dirtyLabel={project?._id ? "Unsaved changes" : "New case study"}
          cleanLabel="No changes"
          className="border-t border-[#E4E7E5] rounded-none"
        />
      </div>
    </div>
  );
}

export default function PortfolioPage() {
  const [projects, setProjects] = useState([]);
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
      const response = await apiRequest("/admin/projects");
      setProjects(response.data || []);
    } catch (err) {
      setError(err.message || "Unable to load portfolio");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(load, 0);
    return () => window.clearTimeout(id);
  }, [load]);

  const save = async (data) => {
    try {
      setSaving(true);
      const isUpdate = Boolean(editing?._id);
      await apiRequest(
        isUpdate ? `/admin/projects/${editing._id}` : "/admin/projects",
        {
          method: isUpdate ? "PATCH" : "POST",
          body: JSON.stringify(data),
        }
      );
      toast.success(isUpdate ? "Case study updated" : "Case study created");
      setEditing(null);
      await load();
    } catch (err) {
      toast.error(err.message || "Unable to save project");
    } finally {
      setSaving(false);
    }
  };

  const confirmRemove = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await apiRequest(`/admin/projects/${deleteTarget._id}`, {
        method: "DELETE",
      });
      toast.success("Case study deleted");
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message || "Unable to delete project");
    } finally {
      setDeleting(false);
    }
  };

  const columns = useMemo(
    () => [
      {
        key: "project",
        header: "Project",
        cellClassName: "min-w-[280px]",
        render: (project) => (
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={project.image || "/images/office/case-study-product.webp"}
              alt=""
              className="h-11 w-16 shrink-0 rounded-[6px] border border-[#E4E7E5] object-cover"
              onError={(e) => {
                e.currentTarget.src = "/images/office/case-study-product.webp";
              }}
            />
            <div className="min-w-0">
              <p className="truncate font-semibold text-[#17211F]">
                {project.title}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#5C6865]">
                <span className="font-mono text-[#76827F]">
                  /case-studies/{project.slug}
                </span>
                {project.content ? (
                  <StatusBadge variant="info" label="Rich story" />
                ) : null}
              </div>
            </div>
          </div>
        ),
      },
      {
        key: "category",
        header: "Category",
        render: (project) => (
          <span className="inline-flex rounded-[6px] border border-[#E4E7E5] bg-[#F2F4F3] px-2 py-0.5 text-[12px] font-medium text-[#17211F]">
            {project.category || "General"}
          </span>
        ),
      },
      {
        key: "techStack",
        header: "Tech stack",
        render: (project) => (
          <div className="flex max-w-[220px] flex-wrap gap-1">
            {(project.techStack || []).slice(0, 3).map((t) => (
              <span
                key={t}
                className="rounded-[4px] border border-[#E4E7E5] bg-[#F7F8F7] px-1.5 py-0.5 text-[11px] font-medium text-[#5C6865]"
              >
                {t}
              </span>
            ))}
            {(project.techStack || []).length > 3 ? (
              <span className="self-center text-[11px] font-medium text-[#76827F] tabular-nums">
                +{project.techStack.length - 3}
              </span>
            ) : null}
          </div>
        ),
      },
      {
        key: "visibility",
        header: "Visibility",
        render: (project) => (
          <div className="flex items-center gap-1.5">
            <StatusBadge
              variant={project.isActive ? "success" : "neutral"}
              label={project.isActive ? "Live" : "Draft"}
              dot
            />
            {project.isFeatured ? (
              <StatusBadge variant="info" label="Featured" />
            ) : null}
          </div>
        ),
      },
      {
        key: "actions",
        header: "Actions",
        headerClassName: "text-right",
        cellClassName: "text-right whitespace-nowrap",
        render: (project) => (
          <div className="inline-flex items-center gap-1">
            <a
              href={`https://www.kraviona.com/case-studies/${project.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#E4E7E5] text-[#5C6865] transition-colors hover:bg-[#F7F8F7] hover:text-[#17211F]"
              title="Preview on live site"
              aria-label={`Preview ${project.title}`}
            >
              <Eye className="h-3.5 w-3.5" />
            </a>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setEditing(project)}
              title="Edit case study"
              aria-label={`Edit ${project.title}`}
              className="h-8 w-8 p-0"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </Button>
            {project.projectUrl ? (
              <a
                href={project.projectUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#E4E7E5] text-[#5C6865] transition-colors hover:bg-[#F7F8F7] hover:text-[#17211F]"
                title="Visit live site"
                aria-label={`Visit live URL for ${project.title}`}
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : null}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDeleteTarget(project)}
              title="Delete case study"
              aria-label={`Delete ${project.title}`}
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
        title="Portfolio & Case Studies"
        description="Publish engineered case studies with rich storytelling, tech stacks, live links, and measurable outcomes."
        meta={`${projects.length} projects`}
        actions={
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={() => setEditing(EMPTY)}
          >
            <Plus className="h-4 w-4" />
            Add case study
          </Button>
        }
      />

      <div className="mx-auto max-w-[1440px] space-y-5 p-4 sm:p-6">
        <DataTable
          columns={columns}
          rows={projects}
          loading={loading}
          error={error}
          onRetry={load}
          stickyFirst
          stickyLast
          emptyProps={{
            icon: FolderKanban,
            title: "No portfolio projects yet",
            description:
              "Add your first case study to showcase engineered products on the website.",
            action: (
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => setEditing(EMPTY)}
              >
                <Plus className="h-3.5 w-3.5" />
                Add case study
              </Button>
            ),
          }}
        />

        {editing ? (
          <ProjectForm
            key={editing._id || "new"}
            project={editing}
            saving={saving}
            onClose={() => setEditing(null)}
            onSave={save}
          />
        ) : null}

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="Delete case study"
          description={`"${deleteTarget?.title}" will be permanently removed from the website.`}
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