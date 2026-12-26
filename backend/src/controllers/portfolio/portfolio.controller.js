import slugify from "slugify";
import { Project } from "../../models/portfolio/project.model.js";
import { publicProjects } from "../../data/publicCatalog.js";
import { recordActivity } from "../../utils/activityLogger.js";
import { parseBoolean } from "../../utils/requestValues.js";
import { invalidateSearchIndex } from "../../services/search/search.service.js";
import { revalidateFrontend } from "../../utils/revalidateFrontend.js";

async function syncPortfolioFrontend(slug, previousSlug = "") {
  try {
    const paths = new Set([
      "/",
      "/case-studies",
      "/gallery",
      "/instant-website-development-deployment",
      "/sitemap",
      "/sitemap.xml",
      "/sitemap_index.xml",
      "/sitemap/pages.xml",
    ]);
    const tags = ["projects"];
    if (slug) {
      paths.add(`/case-studies/${slug}`);
      tags.push(`project-${slug}`);
    }
    if (previousSlug && previousSlug !== slug) {
      paths.add(`/case-studies/${previousSlug}`);
      tags.push(`project-${previousSlug}`);
    }
    await revalidateFrontend({ paths: Array.from(paths), tags, revalidateSitemap: true });
  } catch (err) {
    console.warn("[REVALIDATE_PORTFOLIO_WARN]", err?.message);
  }
}

const canManage = (user) => ["super_admin", "admin", "editor"].includes(user?.role);
const canManageAll = (user) => user?.role === "admin";
const text = (value) => String(value || "").trim();
const list = (value) => Array.isArray(value) ? value.map(text).filter(Boolean) : [];
const normalize = (body) => ({
  title: text(body.title),
  slug: slugify(text(body.slug || body.title), { lower: true, strict: true }),
  category: text(body.category) || "Project",
  image: text(body.image) || "/images/office/case-study-product.webp",
  imageAlt: text(body.imageAlt),
  description: text(body.description),
  content: typeof body.content === "string" ? body.content.trim() : "",
  client: text(body.client),
  duration: text(body.duration),
  githubUrl: text(body.githubUrl),
  gallery: list(body.gallery),
  metrics: Array.isArray(body.metrics)
    ? body.metrics.map((m) => ({ label: text(m?.label), value: text(m?.value) })).filter((m) => m.label || m.value)
    : [],
  overview: text(body.overview),
  challenge: text(body.challenge),
  solution: text(body.solution),
  results: list(body.results),
  techStack: list(body.techStack),
  projectUrl: text(body.projectUrl || body.liveUrl),
  isActive: parseBoolean(body.isActive, true),
  isFeatured: parseBoolean(body.isFeatured, true),
  order: Number(body.order) || 0,
});

export const getPublicProjects = async (_req, res) => { try { const data = await Project.find({ isActive: true }).sort({ order: 1, createdAt: -1 }).lean(); const fallback = publicProjects.map((project, index) => ({ _id: `default-project-${index + 1}`, ...project, slug: slugify(project.title, { lower: true, strict: true }), techStack: [], isFeatured: true })); return res.status(200).json({ success: true, count: data.length || fallback.length, data: data.length ? data : fallback }); } catch (error) { return res.status(500).json({ success: false, message: error.message }); } };
export const getPublicProject = async (req, res) => {
  try {
    const data = await Project.findOne({ slug: req.params.slug, isActive: true }).lean();
    if (data) return res.status(200).json({ success: true, data });
    const fallback = publicProjects.find((project) => slugify(project.title, { lower: true, strict: true }) === req.params.slug);
    if (!fallback) return res.status(404).json({ success: false, message: "No data found." });
    return res.status(200).json({ success: true, data: { ...fallback, slug: req.params.slug, techStack: [], results: [], overview: fallback.description } });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to fetch project" });
  }
};

export const getProjects = async (req, res) => {
  try {
    if (!canManage(req.user)) return res.status(403).json({ success: false, message: "Forbidden" });
    const data = await Project.find(canManageAll(req.user) ? {} : { createdBy: req.user.id }).sort({ order: 1, createdAt: -1 }).lean();
    return res.status(200).json({ success: true, message: data.length ? "Portfolio fetched" : "No data found.", data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to fetch portfolio projects" });
  }
};

export const createProject = async (req, res) => {
  try {
    if (!canManage(req.user)) return res.status(403).json({ success: false, message: "Forbidden" });
    const value = normalize(req.body);
    if (!value.title || !value.description) return res.status(400).json({ success: false, message: "Title and description are required" });
    const data = await Project.create({ ...value, createdBy: req.user.id });
    invalidateSearchIndex();
    await syncPortfolioFrontend(data.slug);
    await recordActivity(req, { userID: req.user.id, module: "portfolio", action: "created", resourceId: data._id, resourceName: data.title, after: { title: data.title, isActive: data.isActive } });
    return res.status(201).json({ success: true, message: "Portfolio project created", data });
  } catch (error) {
    return res.status(error.code === 11000 ? 409 : 500).json({ success: false, message: error.code === 11000 ? "A project with this slug already exists" : error.message });
  }
};

export const updateProject = async (req, res) => {
  try {
    if (!canManage(req.user)) return res.status(403).json({ success: false, message: "Forbidden" });
    const project = await Project.findOne(canManageAll(req.user) ? { _id: req.params.id } : { _id: req.params.id, createdBy: req.user.id });
    if (!project) return res.status(404).json({ success: false, message: "No data found." });
    const before = { title: project.title, slug: project.slug, isActive: project.isActive };
    Object.assign(project, normalize({ ...project.toObject(), ...req.body }));
    await project.save();
    invalidateSearchIndex();
    await syncPortfolioFrontend(project.slug, before.slug);
    await recordActivity(req, { userID: req.user.id, module: "portfolio", action: "updated", resourceId: project._id, resourceName: project.title, before, after: { title: project.title, slug: project.slug, isActive: project.isActive } });
    return res.status(200).json({ success: true, message: "Portfolio project updated", data: project });
  } catch (error) {
    return res.status(error.code === 11000 ? 409 : 500).json({ success: false, message: error.code === 11000 ? "A project with this slug already exists" : error.message });
  }
};

export const deleteProject = async (req, res) => {
  try {
    if (!canManage(req.user)) return res.status(403).json({ success: false, message: "Forbidden" });
    const data = await Project.findOneAndDelete(canManageAll(req.user) ? { _id: req.params.id } : { _id: req.params.id, createdBy: req.user.id });
    if (!data) return res.status(404).json({ success: false, message: "No data found." });
    invalidateSearchIndex();
    await syncPortfolioFrontend(data.slug);
    await recordActivity(req, { userID: req.user.id, module: "portfolio", action: "deleted", resourceId: data._id, resourceName: data.title, before: { title: data.title, slug: data.slug } });
    return res.status(200).json({ success: true, message: "Portfolio project deleted" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Failed to delete project" });
  }
};
