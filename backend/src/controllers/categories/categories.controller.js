import { Auth } from "../../models/auth/auth.models.js";
import { CategoryModel } from "../../models/blog/category.model.js";
import { PostModel } from "../../models/blog/post.model.js";
import { revalidateFrontend } from "../../utils/revalidateFrontend.js";
import slugify from "slugify";

async function syncCategoryFrontend(slug, previousSlug = "") {
  try {
    const paths = new Set([
      "/",
      "/blog",
      "/news",
      "/category",
      "/sitemap",
      "/sitemap.xml",
      "/sitemap_index.xml",
      "/sitemap/categories.xml",
      "/sitemap/all.xml",
      "/llms.txt",
      "/ai.txt",
    ]);
    const tags = ["categories", "posts", "sitemap"];
    if (slug) {
      paths.add(`/category/${slug}`);
      paths.add(`/${slug}`);
      paths.add(`/sitemap/category-${slug}.xml`);
      tags.push(`category-${slug}`);
    }
    if (previousSlug && previousSlug !== slug) {
      paths.add(`/category/${previousSlug}`);
      paths.add(`/${previousSlug}`);
      paths.add(`/sitemap/category-${previousSlug}.xml`);
      tags.push(`category-${previousSlug}`);
    }
    await revalidateFrontend({
      paths: Array.from(paths),
      tags,
      revalidateSitemap: true,
    });
  } catch (err) {
    console.warn("[REVALIDATE_CATEGORY_WARN]", err?.message);
  }
}

export const createCategory = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ message: "Unauthorized", success: false });
    if (user.role !== "admin") return res.status(403).json({ message: "Only admin can manage categories", success: false });
    const isExist = await Auth.findById(user.id);
    if (!isExist) return res.status(404).json({ message: "User not found", success: false });

    const {
      name, description, slug, status, contentType,
      metaTitle, metaDescription, metaKeywords, canonicalUrl,
      ogTitle, ogDescription, ogImage,
      twitterTitle, twitterDescription, twitterImage
    } = req.body;

    if (!name) return res.status(400).json({ message: "Name is required", success: false });
    if (!description) return res.status(400).json({ message: "Description is required", success: false });
    if (!slug) return res.status(400).json({ message: "Slug is required", success: false });

    const isCategory = await CategoryModel.findOne({
      $or: [{ name: name.toLowerCase().trim() }, { slug: slug.toLowerCase().trim() }]
    }).select("name slug");
    if (isCategory) return res.status(409).json({ message: "Category already exists", success: false });

    const category = new CategoryModel({
      name: name.toLowerCase().trim(),
      description: description.trim(),
      slug: slugify(slug.toLowerCase().trim(), { lower: true, strict: true }),
      status: status || "published",
      contentType: ["blog", "news", "all"].includes(contentType) ? contentType : "blog",
      metaTitle: metaTitle || "",
      metaDescription: metaDescription || "",
      metaKeywords: metaKeywords || [],
      canonicalUrl: canonicalUrl || "",
      ogTitle: ogTitle || "",
      ogDescription: ogDescription || "",
      ogImage: ogImage || "",
      twitterTitle: twitterTitle || "",
      twitterDescription: twitterDescription || "",
      twitterImage: twitterImage || "",
      userID: user.id,
      authorDetails: {
        name: isExist.name,
        email: isExist.email,
        avatar: isExist.avatar,
        username: isExist.username,
      },
      postCount: 0,
    });

    await category.save();
    await syncCategoryFrontend(category.slug);
    return res.status(201).json({ message: "Category created successfully", success: true, data: category });
  } catch (error) {
    return res.status(500).json({ message: error.message, success: false });
  }
};

// Public — published only, with optional contentType filter.
// Omitting contentType returns all categories (backward compatible for sitemap/LLMs.txt).
export const getCategories = async (req, res) => {
  try {
    const query = { status: "published" };
    const contentTypeFilter = String(req.query.contentType || "").trim().toLowerCase();
    if (contentTypeFilter === "news") {
      query.contentType = { $in: ["news", "all"] };
    } else if (contentTypeFilter === "blog") {
      query.$or = [
        { contentType: { $in: ["blog", "all"] } },
        { contentType: { $exists: false } },
        { contentType: null },
        { contentType: "" },
      ];
    }
    const categories = await CategoryModel.find(query)
      .select("-__v")
      .sort({ createdAt: -1 })
      .lean();
    const counts = await PostModel.aggregate([
      { $match: { status: "published" } },
      { $group: { _id: "$categoryID", postCount: { $sum: 1 } } },
    ]);
    const countByCategory = new Map(
      counts.map(({ _id, postCount }) => [String(_id), postCount]),
    );
    const categoriesWithCounts = categories.map((category) => ({
      ...category,
      postCount: countByCategory.get(String(category._id)) || 0,
    }));
    return res.status(200).json({
      message: categoriesWithCounts.length ? "Categories found" : "No categories found",
      success: true,
      data: categoriesWithCounts,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message, success: false });
  }
};

// Admin — all categories with pagination + filter
export const getAllCategories = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ message: "Unauthorized", success: false });
    if (!["super_admin", "admin", "editor"].includes(user.role)) {
      return res.status(403).json({ message: "Forbidden (Not An Admin)", success: false });
    }

    const { status, page = 1, limit = 20, search } = req.query;
    const currentPage = Math.max(Number.parseInt(page, 10) || 1, 1);
    const perPage = Math.min(Math.max(Number.parseInt(limit, 10) || 20, 1), 50);
    const query = user.role === "admin" ? {} : { userID: user.id };
    if (status) query.status = status;
    if (search) query.name = { $regex: search, $options: "i" };

    const [categories, total] = await Promise.all([
      CategoryModel.find(query)
        .select("-__v")
        .sort({ createdAt: -1 })
        .skip((currentPage - 1) * perPage)
        .limit(perPage),
      CategoryModel.countDocuments(query),
    ]);

    return res.status(200).json({
      message: categories.length ? "Categories found" : "No categories found",
      success: true,
      data: categories,
      pagination: {
        total,
        page: currentPage,
        limit: perPage,
        totalPages: Math.ceil(total / perPage),
      },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message, success: false });
  }
};

// Get single category by ID or slug
export const getCategoryByIdOrSlug = async (req, res) => {
  try {
    const { id } = req.params;
    const isObjectId = id.match(/^[0-9a-fA-F]{24}$/);
    const category = await CategoryModel.findOne(
      isObjectId ? { _id: id } : { slug: id }
    ).select("-__v").lean();

    if (!category) return res.status(404).json({ message: "Category not found", success: false });
    const postCount = await PostModel.countDocuments({
      categoryID: category._id,
      status: "published",
    });
    return res.status(200).json({
      message: "Category found",
      success: true,
      data: { ...category, postCount },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message, success: false });
  }
};

// Update category
export const updateCategory = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ message: "Unauthorized", success: false });
    const { id } = req.params;
    const category = await CategoryModel.findById(id);
    if (!category) return res.status(404).json({ message: "Category not found", success: false });
    if (user.role !== "admin" && String(category.userID) !== String(user.id)) {
      return res.status(403).json({ message: "You can update only your own category", success: false });
    }

    const previousSlug = category.slug;
    const {
      name, description, slug, status, contentType,
      metaTitle, metaDescription, metaKeywords, canonicalUrl,
      ogTitle, ogDescription, ogImage,
      twitterTitle, twitterDescription, twitterImage
    } = req.body;

    // Conflict check — exclude current doc
    const normalizedName = name !== undefined ? String(name).toLowerCase().trim() : undefined;
    const normalizedSlug = slug !== undefined
      ? slugify(String(slug).trim(), { lower: true, strict: true })
      : undefined;

    if (normalizedName || normalizedSlug) {
      const conflictQuery = { _id: { $ne: id }, $or: [] };
      if (normalizedName) conflictQuery.$or.push({ name: normalizedName });
      if (normalizedSlug) conflictQuery.$or.push({ slug: normalizedSlug });

      if (conflictQuery.$or.length) {
        const conflict = await CategoryModel.findOne(conflictQuery).select("name slug");
        if (conflict) return res.status(409).json({ message: "Name or slug already in use", success: false });
      }
    }

    const updates = {
      ...(normalizedName !== undefined && { name: normalizedName }),
      ...(description !== undefined && { description: String(description).trim() }),
      ...(normalizedSlug !== undefined && { slug: normalizedSlug }),
      ...(status !== undefined && { status }),
      ...(contentType !== undefined && ["blog", "news", "all"].includes(contentType) && { contentType }),
      ...(metaTitle !== undefined && { metaTitle }),
      ...(metaDescription !== undefined && { metaDescription }),
      ...(metaKeywords !== undefined && { metaKeywords }),
      ...(canonicalUrl !== undefined && { canonicalUrl }),
      ...(ogTitle !== undefined && { ogTitle }),
      ...(ogDescription !== undefined && { ogDescription }),
      ...(ogImage !== undefined && { ogImage }),
      ...(twitterTitle !== undefined && { twitterTitle }),
      ...(twitterDescription !== undefined && { twitterDescription }),
      ...(twitterImage !== undefined && { twitterImage }),
    };

    const updated = await CategoryModel.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select("-__v");

    await syncCategoryFrontend(updated?.slug || previousSlug, previousSlug);
    return res.status(200).json({ message: "Category updated successfully", success: true, data: updated });
  } catch (error) {
    return res.status(500).json({ message: error.message, success: false });
  }
};

// Delete category
export const deleteCategory = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ message: "Unauthorized", success: false });

    const { id } = req.params;
    const category = await CategoryModel.findById(id);
    if (!category) return res.status(404).json({ message: "Category not found", success: false });
    if (user.role !== "admin" && String(category.userID) !== String(user.id)) {
      return res.status(403).json({ message: "You can delete only your own category", success: false });
    }

    const attachedPostCount = await PostModel.countDocuments({ categoryID: category._id });
    if (attachedPostCount > 0) {
      return res.status(400).json({
        message: `Cannot delete — category has ${attachedPostCount} post(s) attached`,
        success: false,
      });
    }

    await CategoryModel.findByIdAndDelete(id);
    await syncCategoryFrontend(category.slug);
    return res.status(200).json({ message: "Category deleted successfully", success: true });
  } catch (error) {
    return res.status(500).json({ message: error.message, success: false });
  }
};
