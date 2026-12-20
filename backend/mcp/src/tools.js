import { assertDeleteAllowed, assertWriteAllowed, config } from "./config.js";
import {
  applySmartBlogDefaults,
  auditBlogPost,
  BLOG_GUIDELINES_MARKDOWN,
  BLOG_POST_FIELD_GUIDE,
  extractTableOfContents,
  normalizeSlug,
} from "./guidelines.js";
import {
  blogPostFieldsProperties,
  createBlogPostInputSchema,
  updateBlogPostInputSchema,
} from "./schema.js";

const okResult = (payload) => ({
  content: [
    {
      type: "text",
      text: typeof payload === "string" ? payload : JSON.stringify(payload, null, 2),
    },
  ],
});

const errorResult = (message, details) => ({
  isError: true,
  content: [
    {
      type: "text",
      text: JSON.stringify(
        {
          success: false,
          error: message,
          ...(details ? { details } : {}),
        },
        null,
        2,
      ),
    },
  ],
});

const validatePayloadConstraints = (data, { isCreate = false } = {}) => {
  const errors = [];

  if (isCreate) {
    for (const key of ["title", "content", "excerpt", "primaryTopicCluster", "category"]) {
      if (!data[key] || !String(data[key]).trim()) {
        errors.push(`"${key}" is required.`);
      }
    }
    if (!data.featuredImage?.url || !String(data.featuredImage.url).trim()) {
      errors.push('"featuredImage.url" is required.');
    }
  }

  if (data.title !== undefined) {
    const len = String(data.title).trim().length;
    if (len < 10 || len > 200) {
      errors.push(`"title" must be 10–200 characters (got ${len}).`);
    }
  }

  if (data.excerpt !== undefined) {
    const len = String(data.excerpt).trim().length;
    if (len < 10 || len > 500) {
      errors.push(`"excerpt" must be 10–500 characters (got ${len}).`);
    }
  }

  if (data.content !== undefined && String(data.content).trim().length < 10) {
    errors.push('"content" must be at least 10 characters.');
  }

  if (data.quickAnswer !== undefined && String(data.quickAnswer).trim().length > 600) {
    errors.push('"quickAnswer" must be 600 characters or fewer.');
  }

  if (data.metaTitle !== undefined && String(data.metaTitle).trim().length > 200) {
    errors.push('"metaTitle" must be 200 characters or fewer.');
  }

  if (data.metaDescription !== undefined && String(data.metaDescription).trim().length > 300) {
    errors.push('"metaDescription" must be 300 characters or fewer.');
  }

  if (Array.isArray(data.keyTakeaways)) {
    data.keyTakeaways.forEach((item, idx) => {
      if (String(item || "").trim().length > 240) {
        errors.push(`"keyTakeaways[${idx}]" exceeds 240 characters.`);
      }
    });
  }

  if (data.videoEmbedded?.duration && !/^PT(\d+H)?(\d+M)?(\d+S)?$/.test(String(data.videoEmbedded.duration))) {
    errors.push('"videoEmbedded.duration" must follow ISO 8601 duration (e.g. PT5M30S).');
  }

  if (data.status === "scheduled") {
    const date = data.scheduledAt ? new Date(data.scheduledAt) : null;
    if (!date || Number.isNaN(date.getTime())) {
      errors.push('"scheduledAt" (valid future ISO date-time) is required when status="scheduled".');
    } else if (date.getTime() <= Date.now()) {
      errors.push('"scheduledAt" must be in the future.');
    }
  }

  if (errors.length > 0) {
    throw new Error(`Validation failed: ${errors.join(" ")}`);
  }
};

export const BLOG_MCP_TOOLS = [
  {
    name: "get_blog_guidelines",
    description:
      "Returns Kraviona's complete AEO, SEO, GEO, and E-E-A-T guidelines, every blog post field specification, and the 100-point scoring rubric. Call this before writing or optimizing a blog post.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        section: {
          type: "string",
          enum: ["all", "seo", "aeo", "geo", "eeat", "fields"],
          default: "all",
          description: "Optional filter to return all guidelines or only the field table.",
        },
      },
    },
  },
  {
    name: "list_blog_categories",
    description:
      "Lists published blog categories (read-only helper so you pass a valid category name or slug when creating or updating a blog post).",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
  },
  {
    name: "list_blog_posts",
    description:
      "Lists Kraviona blog posts only (contentType='blog') with pagination and filtering by status, category, search query, or indexability.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        page: { type: "number", minimum: 1, default: 1 },
        limit: { type: "number", minimum: 1, maximum: 50, default: 20 },
        status: {
          type: "string",
          enum: ["draft", "published", "scheduled", "archived"],
        },
        category: {
          type: "string",
          description: "Filter by category slug or name.",
        },
        search: {
          type: "string",
          description: "Search across title, slug, and author name.",
        },
        indexability: {
          type: "string",
          enum: ["indexed", "noindex"],
        },
      },
    },
  },
  {
    name: "get_blog_post",
    description:
      "Reads a single blog post (by id or slug) with ALL core, SEO, AEO, GEO, E-E-A-T, social, and media fields plus a live 100-point AEO/SEO/GEO audit report.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        id: {
          type: "string",
          pattern: "^[a-fA-F0-9]{24}$",
          description: "MongoDB ObjectId of the blog post.",
        },
        slug: {
          type: "string",
          description: "Slug of the blog post (alternative to id).",
        },
      },
    },
  },
  {
    name: "audit_blog_post",
    description:
      "Runs Kraviona's 100-point SEO + AEO + GEO + E-E-A-T audit without modifying data. Audit either an existing blog post (by id/slug) or an inline draft post object.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        id: {
          type: "string",
          pattern: "^[a-fA-F0-9]{24}$",
          description: "Existing blog post ObjectId to audit.",
        },
        slug: {
          type: "string",
          description: "Existing blog post slug to audit.",
        },
        draft: {
          type: "object",
          additionalProperties: false,
          description: "Inline draft blog post fields to audit before creating/updating.",
          properties: blogPostFieldsProperties,
        },
      },
    },
  },
  {
    name: "create_blog_post",
    description:
      "Creates a new Kraviona blog post (strictly contentType='blog') supporting ALL SEO, AEO, GEO, E-E-A-T, media, social, and scheduling fields. Defaults to status='draft'.",
    inputSchema: createBlogPostInputSchema,
  },
  {
    name: "update_blog_post",
    description:
      "Updates an existing Kraviona blog post (by id or targetSlug) with partial or full updates across ALL SEO, AEO, GEO, E-E-A-T, media, social, and status fields. Preserves existing slug unless slug + allowSlugChange=true are explicitly provided.",
    inputSchema: updateBlogPostInputSchema,
  },
  {
    name: "delete_blog_post",
    description:
      "Permanently deletes a Kraviona blog post (strictly contentType='blog') by id or slug. Requires confirmation='DELETE_BLOG_POST' or confirmSlug matching the post's slug.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        id: {
          type: "string",
          pattern: "^[a-fA-F0-9]{24}$",
          description: "MongoDB ObjectId of the blog post to delete.",
        },
        slug: {
          type: "string",
          description: "Slug of the blog post to delete (alternative to id).",
        },
        confirmSlug: {
          type: "string",
          description: "Safety check: exact slug of the blog post being deleted.",
        },
        confirmation: {
          type: "string",
          enum: ["DELETE_BLOG_POST"],
          description: "Alternative safety check: set to 'DELETE_BLOG_POST'.",
        },
      },
    },
  },
];

export const createToolHandler = (apiClient) => async (name, rawArgs = {}) => {
  const args = rawArgs && typeof rawArgs === "object" ? rawArgs : {};

  try {
    switch (name) {
      case "get_blog_guidelines": {
        const section = String(args.section || "all").toLowerCase();
        if (section === "fields") {
          return okResult({
            scope: "blog-only (contentType = 'blog')",
            fieldCount: BLOG_POST_FIELD_GUIDE.length,
            fields: BLOG_POST_FIELD_GUIDE,
          });
        }

        return okResult({
          scope: "blog-only (contentType = 'blog')",
          siteUrl: config.siteUrl,
          guidelinesMarkdown: BLOG_GUIDELINES_MARKDOWN,
          fieldCount: BLOG_POST_FIELD_GUIDE.length,
          fields: BLOG_POST_FIELD_GUIDE,
        });
      }

      case "list_blog_categories": {
        const categories = await apiClient.listBlogCategories();
        return okResult({
          count: categories.length,
          categories: categories.map((cat) => ({
            id: cat._id,
            name: cat.name,
            slug: cat.slug,
            contentType: cat.contentType || "blog",
            postCount: cat.postCount ?? 0,
            description: cat.description || "",
          })),
        });
      }

      case "list_blog_posts": {
        const result = await apiClient.listBlogPosts({
          page: args.page,
          limit: args.limit,
          status: args.status,
          category: args.category,
          search: args.search,
          indexability: args.indexability,
        });

        return okResult({
          pagination: result.pagination,
          count: result.posts.length,
          posts: result.posts.map((p) => ({
            id: p._id,
            title: p.title,
            slug: p.slug,
            status: p.status,
            contentType: p.contentType || "blog",
            category: p.category,
            url: `${config.siteUrl}/${p.category?.slug || "blog"}/${p.slug}`,
            excerpt: p.excerpt,
            views: p.views ?? 0,
            commentCount: p.commentCount ?? 0,
            isNoIndex: Boolean(p.isNoIndex),
            contentSourceType: p.contentSourceType || "Human",
            publishedAt: p.publishedAt || null,
            scheduledAt: p.scheduledAt || null,
            updatedAt: p.updatedAt || null,
          })),
        });
      }

      case "get_blog_post": {
        const post = await apiClient.getBlogPost({
          id: args.id,
          slug: args.slug,
        });
        const audit = auditBlogPost(post);
        return okResult({
          post,
          publicUrl: `${config.siteUrl}/${post.category?.slug || "blog"}/${post.slug}`,
          audit,
        });
      }

      case "audit_blog_post": {
        let target = args.draft || null;
        if (!target && (args.id || args.slug)) {
          target = await apiClient.getBlogPost({ id: args.id, slug: args.slug });
        }
        if (!target) {
          return errorResult("Provide 'id', 'slug', or 'draft' object to audit.");
        }
        const audit = auditBlogPost(target);
        return okResult({
          title: target.title || "(untitled)",
          slug: target.slug || "(none)",
          status: target.status || "draft",
          audit,
        });
      }

      case "create_blog_post": {
        assertWriteAllowed("create blog post");
        const {
          autoFill = true,
          strictSeoCheck = false,
          reviewedBy,
          lastReviewedAt,
          nextReviewDueAt,
          ...rawPostFields
        } = args;

        let payload = { ...rawPostFields, contentType: "blog" };

        if (autoFill) {
          let categorySlugFallback = normalizeSlug(
            typeof payload.category === "string" ? payload.category : payload.category?.slug || "blog",
          );
          try {
            const cats = await apiClient.listBlogCategories();
            const matched = cats.find(
              (c) =>
                normalizeSlug(c.slug) === categorySlugFallback ||
                normalizeSlug(c.name) === categorySlugFallback,
            );
            if (matched?.slug) categorySlugFallback = matched.slug;
          } catch {
            // Non-fatal fallback if category list is unreachable
          }
          payload = applySmartBlogDefaults(payload, categorySlugFallback);
        }

        validatePayloadConstraints(payload, { isCreate: true });

        const preAudit = auditBlogPost({
          ...payload,
          ...(reviewedBy ? { reviewedBy } : {}),
          ...(lastReviewedAt ? { lastReviewedAt } : {}),
        });

        if (strictSeoCheck && payload.status === "published" && !preAudit.readyToPublish) {
          return errorResult(
            `Blocked publish because strictSeoCheck=true and SEO/AEO/GEO score is ${preAudit.score}/100 (minimum 70 required, and isNoIndex must be false).`,
            { audit: preAudit },
          );
        }

        let created = await apiClient.createBlogPost(payload);

        // Backend createPost does not destructure reviewedBy / lastReviewedAt / nextReviewDueAt,
        // while updatePost does. Apply them right after create if supplied.
        if (
          created?._id &&
          (reviewedBy !== undefined || lastReviewedAt !== undefined || nextReviewDueAt !== undefined)
        ) {
          created = await apiClient.updateBlogPost(created._id, {
            ...(reviewedBy !== undefined ? { reviewedBy } : {}),
            ...(lastReviewedAt !== undefined ? { lastReviewedAt } : {}),
            ...(nextReviewDueAt !== undefined ? { nextReviewDueAt } : {}),
          });
        }

        const postAudit = auditBlogPost(created);
        return okResult({
          success: true,
          message: "Blog post created successfully.",
          id: created?._id,
          slug: created?.slug,
          status: created?.status,
          publicUrl: `${config.siteUrl}/${created?.category?.slug || "blog"}/${created?.slug}`,
          post: created,
          audit: postAudit,
        });
      }

      case "update_blog_post": {
        assertWriteAllowed("update blog post");
        const {
          id,
          targetSlug,
          allowSlugChange = false,
          autoSyncToc = true,
          strictSeoCheck = false,
          ...updatesRaw
        } = args;

        if (!id && !targetSlug) {
          return errorResult("Provide 'id' or 'targetSlug' to identify the blog post to update.");
        }

        const existing = await apiClient.getBlogPost({ id, slug: targetSlug });
        const updates = { ...updatesRaw, contentType: "blog" };

        if (Object.keys(updatesRaw).length === 0) {
          return errorResult("No update fields were provided.");
        }

        // Guard against accidental slug change!
        // Backend updatePost re-slugifies from title whenever title is provided without slug.
        const requestedSlug = updates.slug !== undefined ? normalizeSlug(updates.slug) : undefined;
        if (requestedSlug && requestedSlug !== existing.slug) {
          if (existing.status === "published" && !allowSlugChange) {
            return errorResult(
              `Refused to change slug on published post "${existing.slug}" to "${requestedSlug}". Set allowSlugChange=true if you intentionally want a new URL (301 redirect history will record the previous slug).`,
            );
          }
          updates.slug = requestedSlug;
        } else if (updates.title !== undefined && updates.slug === undefined) {
          updates.slug = existing.slug;
        }

        // Auto-sync tableOfContents when content changes unless caller explicitly passed tableOfContents
        if (
          autoSyncToc &&
          updates.content !== undefined &&
          updates.tableOfContents === undefined
        ) {
          const extracted = extractTableOfContents(updates.content);
          if (extracted.length > 0) {
            updates.tableOfContents = extracted;
          }
        }

        // Default canonicalUrl if slug changed and canonicalUrl wasn't specified
        if (updates.slug && updates.slug !== existing.slug && updates.canonicalUrl === undefined) {
          const nextCatSlug = normalizeSlug(
            typeof updates.category === "string"
              ? updates.category
              : existing.category?.slug || "blog",
          );
          updates.canonicalUrl = `${config.siteUrl}/${nextCatSlug || "blog"}/${updates.slug}`;
        }

        const mergedPreview = {
          ...(typeof existing.toObject === "function" ? existing.toObject() : existing),
          ...updates,
          featuredImage: updates.featuredImage
            ? { ...(existing.featuredImage || {}), ...updates.featuredImage }
            : existing.featuredImage,
          videoEmbedded: updates.videoEmbedded
            ? { ...(existing.videoEmbedded || {}), ...updates.videoEmbedded }
            : existing.videoEmbedded,
          reviewedBy: updates.reviewedBy
            ? { ...(existing.reviewedBy || {}), ...updates.reviewedBy }
            : existing.reviewedBy,
        };

        validatePayloadConstraints(mergedPreview, { isCreate: false });

        const previewAudit = auditBlogPost(mergedPreview);
        if (strictSeoCheck && mergedPreview.status === "published" && !previewAudit.readyToPublish) {
          return errorResult(
            `Blocked publish update because strictSeoCheck=true and SEO/AEO/GEO score is ${previewAudit.score}/100 (minimum 70 required, and isNoIndex must be false).`,
            { audit: previewAudit },
          );
        }

        const updated = await apiClient.updateBlogPost(existing._id, updates);
        const postAudit = auditBlogPost(updated);

        return okResult({
          success: true,
          message: "Blog post updated successfully.",
          id: updated?._id,
          slug: updated?.slug,
          status: updated?.status,
          publicUrl: `${config.siteUrl}/${updated?.category?.slug || "blog"}/${updated?.slug}`,
          post: updated,
          audit: postAudit,
        });
      }

      case "delete_blog_post": {
        assertDeleteAllowed();
        if (!args.id && !args.slug) {
          return errorResult("Provide 'id' or 'slug' of the blog post to delete.");
        }

        const existing = await apiClient.getBlogPost({
          id: args.id,
          slug: args.slug,
        });

        const confirmedByPhrase = args.confirmation === "DELETE_BLOG_POST";
        const confirmedBySlug =
          Boolean(args.confirmSlug) && normalizeSlug(args.confirmSlug) === existing.slug;

        if (!confirmedByPhrase && !confirmedBySlug) {
          return errorResult(
            `Deletion confirmation required. Pass confirmSlug="${existing.slug}" or confirmation="DELETE_BLOG_POST" to permanently delete blog post "${existing.title}".`,
          );
        }

        const res = await apiClient.deleteBlogPost(existing._id);
        return okResult({
          success: true,
          message: res?.message || "Blog post deleted successfully.",
          deleted: {
            id: existing._id,
            title: existing.title,
            slug: existing.slug,
            status: existing.status,
            category: existing.category,
          },
        });
      }

      default:
        return errorResult(`Unknown tool: ${name}`);
    }
  } catch (error) {
    return errorResult(error?.message || "Unexpected blog MCP error", error?.payload);
  }
};
