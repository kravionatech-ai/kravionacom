import fs from "fs/promises";
import { config } from "./config.js";
import { normalizeSlug } from "./guidelines.js";

const OBJECT_ID_RE = /^[a-fA-F0-9]{24}$/;

export const isObjectId = (value) => OBJECT_ID_RE.test(String(value || "").trim());

export const isBlogPostRecord = (post) => {
  if (!post || typeof post !== "object") return false;
  const ct = String(post.contentType || "").trim().toLowerCase();
  return ct === "" || ct === "blog";
};

export const assertIsBlogPost = (post, action = "access") => {
  if (!isBlogPostRecord(post)) {
    throw new Error(
      `Refused to ${action} post "${post?.slug || post?._id}": contentType is "${post?.contentType}". This MCP server operates strictly on blog posts only.`,
    );
  }
};

export async function readSessionToken() {
  if (config.token) return config.token;
  try {
    const raw = await fs.readFile(config.sessionFile, "utf8");
    const parsed = JSON.parse(raw);
    return String(parsed?.accessToken || "").trim();
  } catch {
    return "";
  }
}

export async function saveSessionToken(accessToken, meta = {}) {
  const payload = {
    accessToken,
    apiBaseUrl: config.apiBaseUrl,
    savedAt: new Date().toISOString(),
    ...meta,
  };
  await fs.writeFile(config.sessionFile, JSON.stringify(payload, null, 2), {
    encoding: "utf8",
    mode: 0o600,
  });
}

export async function clearSessionToken() {
  try {
    await fs.unlink(config.sessionFile);
    return true;
  } catch (error) {
    if (error?.code === "ENOENT") return false;
    throw error;
  }
}

export class KravionaBlogApiClient {
  constructor(options = {}) {
    this.apiBaseUrl = options.apiBaseUrl || config.apiBaseUrl;
    this.timeoutMs = options.timeoutMs || config.timeoutMs;
    this.fetchImpl = options.fetchImpl || globalThis.fetch;
    this.cachedToken = options.token || "";
    this.identifier = options.identifier ?? config.identifier;
    this.password = options.password ?? config.password;
  }

  async getToken(forceRefresh = false) {
    if (!forceRefresh && this.cachedToken) return this.cachedToken;

    if (!forceRefresh) {
      const stored = await readSessionToken();
      if (stored) {
        this.cachedToken = stored;
        return stored;
      }
    }

    if (this.identifier && this.password) {
      const token = await this.loginWithCredentials(this.identifier, this.password);
      this.cachedToken = token;
      return token;
    }

    throw new Error(
      "Authentication required. Run `npm run login` in mcp-server, or set KRAVIONA_MCP_TOKEN, or set KRAVIONA_IDENTIFIER & KRAVIONA_PASSWORD.",
    );
  }

  async loginWithCredentials(identifier, password) {
    const data = await this.rawRequest("/mcp-login", {
      method: "POST",
      auth: false,
      body: { identifier, password },
    });

    const accessToken = String(data?.accessToken || "").trim();
    if (!accessToken) {
      throw new Error("Backend /mcp-login did not return an accessToken.");
    }
    return accessToken;
  }

  async rawRequest(endpoint, { method = "GET", body, auth = true, retryAuth = true } = {}) {
    const headers = { Accept: "application/json" };
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    if (auth) {
      const token = await this.getToken(false);
      headers.Authorization = `Bearer ${token}`;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await this.fetchImpl(`${this.apiBaseUrl}${endpoint}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      const text = await response.text();
      let payload = null;
      try {
        payload = text ? JSON.parse(text) : {};
      } catch {
        payload = { success: false, message: text || response.statusText };
      }

      if (response.status === 401 && auth && retryAuth && this.identifier && this.password) {
        this.cachedToken = "";
        const freshToken = await this.getToken(true);
        if (freshToken) {
          return await this.rawRequest(endpoint, {
            method,
            body,
            auth,
            retryAuth: false,
          });
        }
      }

      if (!response.ok || payload?.success === false) {
        const msg =
          payload?.message ||
          payload?.error ||
          `HTTP ${response.status} from ${endpoint}`;
        const err = new Error(msg);
        err.status = response.status;
        err.payload = payload;
        throw err;
      }

      return payload;
    } catch (error) {
      if (error?.name === "AbortError") {
        throw new Error(`Request to ${this.apiBaseUrl}${endpoint} timed out after ${this.timeoutMs}ms.`);
      }
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  async whoami() {
    return await this.rawRequest("/me", { method: "GET", auth: true });
  }

  async listBlogCategories() {
    const res = await this.rawRequest("/categories?contentType=blog", {
      method: "GET",
      auth: false,
    });
    return Array.isArray(res?.data) ? res.data : [];
  }

  async listBlogPosts({ page = 1, limit = 20, status, category, search, indexability } = {}) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));
    const normalizedCategory = category ? normalizeSlug(category) : "";
    const trimmedSearch = String(search || "").trim();

    // Note: backend privatePosts controller shares `filter.$or` across search,
    // contentType=blog, and category. To ensure none of them clobber each other,
    // pass at most one $or-based param to backend and apply remaining filters here.
    const buildQuery = (pageNum, perPage) => {
      const params = new URLSearchParams();
      params.set("page", String(pageNum));
      params.set("limit", String(perPage));
      if (status) params.set("status", String(status).trim().toLowerCase());
      if (indexability) params.set("indexability", String(indexability).trim().toLowerCase());

      if (trimmedSearch) {
        params.set("search", trimmedSearch);
      } else if (normalizedCategory && normalizedCategory !== "all") {
        params.set("category", normalizedCategory);
      } else {
        params.set("contentType", "blog");
      }
      return `/private/posts?${params.toString()}`;
    };

    const res = await this.rawRequest(buildQuery(safePage, safeLimit), {
      method: "GET",
      auth: true,
    });

    const rawPosts = Array.isArray(res?.data) ? res.data : [];
    const searchLower = trimmedSearch.toLowerCase();

    const filtered = rawPosts.filter((post) => {
      if (!isBlogPostRecord(post)) return false;
      if (normalizedCategory && normalizedCategory !== "all") {
        const catSlug = normalizeSlug(post?.category?.slug || post?.category?.name || "");
        if (catSlug !== normalizedCategory) return false;
      }
      if (searchLower) {
        const hay = `${post.title || ""} ${post.slug || ""} ${post.author?.name || ""}`.toLowerCase();
        if (!hay.includes(searchLower)) return false;
      }
      return true;
    });

    return {
      posts: filtered,
      pagination: res?.pagination || {
        totalPosts: filtered.length,
        currentPage: safePage,
        totalPages: 1,
        limit: safeLimit,
      },
    };
  }

  async getBlogPost({ id, slug } = {}) {
    const trimmedId = String(id || "").trim();
    const trimmedSlug = normalizeSlug(slug || "");

    if (!trimmedId && !trimmedSlug) {
      throw new Error("Provide either 'id' (24-char ObjectId) or 'slug' to fetch a blog post.");
    }

    if (trimmedId) {
      if (!isObjectId(trimmedId)) {
        throw new Error(`Invalid MongoDB ObjectId: "${trimmedId}".`);
      }
      const res = await this.rawRequest(`/private/post/${trimmedId}`, {
        method: "GET",
        auth: true,
      });
      const post = res?.data;
      assertIsBlogPost(post, "read");
      return post;
    }

    // Lookup by slug in private posts first (covers drafts/scheduled/archived + published)
    const searchRes = await this.rawRequest(
      `/private/posts?search=${encodeURIComponent(trimmedSlug)}&limit=50`,
      { method: "GET", auth: true },
    );
    const candidates = Array.isArray(searchRes?.data) ? searchRes.data : [];
    const exactMatch = candidates.find(
      (item) => normalizeSlug(item?.slug || "") === trimmedSlug,
    );

    if (exactMatch?._id) {
      assertIsBlogPost(exactMatch, "read");
      const fullRes = await this.rawRequest(`/private/post/${exactMatch._id}`, {
        method: "GET",
        auth: true,
      });
      assertIsBlogPost(fullRes?.data, "read");
      return fullRes.data;
    }

    // Fallback to public slug endpoint (also resolves previousSlugs)
    try {
      const pubRes = await this.rawRequest(`/post/${encodeURIComponent(trimmedSlug)}`, {
        method: "GET",
        auth: false,
      });
      if (pubRes?.data?._id) {
        assertIsBlogPost(pubRes.data, "read");
        const fullRes = await this.rawRequest(`/private/post/${pubRes.data._id}`, {
          method: "GET",
          auth: true,
        });
        assertIsBlogPost(fullRes?.data, "read");
        return fullRes.data;
      }
    } catch {
      // Ignore fallback 404 so we throw a clear not-found message below
    }

    throw new Error(`Blog post with slug "${trimmedSlug}" not found.`);
  }

  async createBlogPost(payload) {
    const body = { ...payload, contentType: "blog" };
    const res = await this.rawRequest("/create-post", {
      method: "POST",
      auth: true,
      body,
    });
    return res?.data;
  }

  async updateBlogPost(id, payload) {
    if (!isObjectId(id)) {
      throw new Error(`Invalid MongoDB ObjectId: "${id}".`);
    }
    const body = { ...payload, contentType: "blog" };
    const res = await this.rawRequest(`/post/${id}`, {
      method: "PATCH",
      auth: true,
      body,
    });
    return res?.data;
  }

  async deleteBlogPost(id) {
    if (!isObjectId(id)) {
      throw new Error(`Invalid MongoDB ObjectId: "${id}".`);
    }
    return await this.rawRequest(`/post/${id}`, {
      method: "DELETE",
      auth: true,
    });
  }
}
