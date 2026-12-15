import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { KravionaBlogApiClient } from "../src/api-client.js";
import {
  applySmartBlogDefaults,
  auditBlogPost,
  extractTableOfContents,
} from "../src/guidelines.js";
import { createBlogMcpServer } from "../src/server.js";
import { createHttpApp } from "../src/http-app.js";

function createMockBackendFetch(seedPosts = []) {
  const posts = new Map(seedPosts.map((p) => [p._id, structuredClone(p)]));
  const categories = [
    {
      _id: "65f000000000000000000101",
      name: "Technical SEO",
      slug: "technical-seo",
      contentType: "blog",
      postCount: 2,
      description: "Technical SEO & Core Web Vitals engineering guides",
    },
    {
      _id: "65f000000000000000000102",
      name: "AI Automation",
      slug: "ai-automation",
      contentType: "blog",
      postCount: 1,
      description: "AI workflows and LLM systems",
    },
  ];
  let seq = 200;

  const jsonResponse = (status, body) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    });

  const fetchImpl = async (url, init = {}) => {
    if (String(url) === "https://claude.ai/oauth/client-metadata.json") {
      return jsonResponse(200, {
        client_id: "https://claude.ai/oauth/client-metadata.json",
        client_name: "Claude (CIMD)",
        redirect_uris: ["https://claude.ai/api/mcp/auth_callback"],
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        token_endpoint_auth_method: "none",
      });
    }

    const parsed = new URL(url);
    const path = parsed.pathname.replace(/^\/api\/v1/, "");
    const method = (init.method || "GET").toUpperCase();
    const body = init.body ? JSON.parse(init.body) : {};

    if (method === "GET" && path === "/categories") {
      return jsonResponse(200, { success: true, data: categories });
    }

    if (method === "GET" && path === "/me") {
      return jsonResponse(200, {
        success: true,
        user: { _id: "65f000000000000000000001", name: "Amar Kumar", role: "super_admin", isActive: true },
      });
    }

    if (method === "POST" && path === "/mcp-login") {
      if (body.identifier === "admin@kraviona.com" && body.password === "Secret123!") {
        return jsonResponse(200, { success: true, accessToken: "kraviona-real-jwt-123" });
      }
      return jsonResponse(401, { success: false, message: "Invalid credentials" });
    }

    if (method === "GET" && path === "/private/posts") {
      const search = (parsed.searchParams.get("search") || "").toLowerCase();
      const status = parsed.searchParams.get("status");
      const all = [...posts.values()].filter((p) => {
        if (status && p.status !== status) return false;
        if (search) {
          return `${p.title} ${p.slug}`.toLowerCase().includes(search);
        }
        return true;
      });
      return jsonResponse(200, {
        success: true,
        data: all,
        pagination: {
          totalPosts: all.length,
          currentPage: 1,
          totalPages: 1,
          limit: 20,
        },
      });
    }

    if (method === "GET" && path.startsWith("/private/post/")) {
      const id = path.split("/").pop();
      const post = posts.get(id);
      if (!post) return jsonResponse(404, { success: false, message: "Post not found" });
      return jsonResponse(200, { success: true, data: post });
    }

    if (method === "POST" && path === "/create-post") {
      seq += 1;
      const id = `65f000000000000000000${seq}`;
      const cat = categories.find(
        (c) => c.slug === body.category || c.name.toLowerCase() === String(body.category || "").toLowerCase(),
      );
      if (!cat) return jsonResponse(404, { success: false, message: "Category not found" });
      const created = {
        _id: id,
        ...body,
        categoryID: cat._id,
        category: { name: cat.name, slug: cat.slug },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      posts.set(id, created);
      return jsonResponse(201, { success: true, data: created });
    }

    if (method === "PATCH" && path.startsWith("/post/")) {
      const id = path.split("/").pop();
      const existing = posts.get(id);
      if (!existing) return jsonResponse(404, { success: false, message: "Post not found" });
      const updated = {
        ...existing,
        ...body,
        featuredImage: body.featuredImage
          ? { ...(existing.featuredImage || {}), ...body.featuredImage }
          : existing.featuredImage,
        reviewedBy: body.reviewedBy
          ? { ...(existing.reviewedBy || {}), ...body.reviewedBy }
          : existing.reviewedBy,
        updatedAt: new Date().toISOString(),
      };
      posts.set(id, updated);
      return jsonResponse(200, { success: true, data: updated });
    }

    if (method === "DELETE" && path.startsWith("/post/")) {
      const id = path.split("/").pop();
      if (!posts.has(id)) return jsonResponse(404, { success: false, message: "Post not found" });
      posts.delete(id);
      return jsonResponse(200, { success: true, message: "Post deleted successfully." });
    }

    return jsonResponse(404, { success: false, message: `Unhandled mock route: ${method} ${path}` });
  };

  return { fetchImpl, posts };
}

async function setupMcpPair(seedPosts = []) {
  const { fetchImpl, posts } = createMockBackendFetch(seedPosts);
  const apiClient = new KravionaBlogApiClient({
    apiBaseUrl: "https://mock.kraviona.local/api/v1",
    token: "mock-jwt-token",
    fetchImpl,
  });

  const server = createBlogMcpServer(apiClient);
  const client = new Client({ name: "blog-mcp-test-client", version: "1.0.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

  await Promise.all([
    server.connect(serverTransport),
    client.connect(clientTransport),
  ]);

  return { client, server, posts };
}

const parseToolJson = (result) => JSON.parse(result.content[0].text);

test("extractTableOfContents and applySmartBlogDefaults populate SEO/AEO defaults", () => {
  const html = "<h2>What is AEO?</h2><p>Answer engine optimization.</p><h3>Why GEO matters</h3><p>Citations.</p>";
  const toc = extractTableOfContents(html);
  assert.equal(toc.length, 2);
  assert.deepEqual(toc[0], { heading: "What is AEO?", anchor: "what-is-aeo", level: 2 });

  const defaults = applySmartBlogDefaults(
    {
      title: "Complete Guide to Technical SEO in Next.js",
      content: html,
      excerpt: "Learn how to architect Next.js applications for crawlability, Core Web Vitals, and AI search.",
      category: "technical-seo",
      primaryTopicCluster: "technical-seo",
      focusKeywords: ["technical seo nextjs"],
      featuredImage: { url: "https://cdn.example.com/seo.webp" },
    },
    "technical-seo",
  );

  assert.equal(defaults.slug, "complete-guide-to-technical-seo-in-nextjs");
  assert.equal(defaults.canonicalUrl, "https://www.kraviona.com/technical-seo/complete-guide-to-technical-seo-in-nextjs");
  assert.equal(defaults.featuredImage.altText, "technical seo nextjs");
  assert.equal(defaults.tableOfContents.length, 2);
  assert.equal(defaults.contentType, "blog");
});

test("auditBlogPost scores 100/100 when all SEO, AEO, GEO, and E-E-A-T fields are present", () => {
  const bodyWords = Array.from({ length: 850 }, (_, i) => `word${i}`).join(" ");
  const fullPost = {
    title: "Technical SEO & GEO Blueprint for Next.js Apps",
    slug: "technical-seo-geo-blueprint-nextjs",
    excerpt: "A complete engineering blueprint covering technical SEO, AEO quick answers, FAQ schema, and GEO citation blocks.",
    metaTitle: "Technical SEO & GEO Blueprint for Next.js | Kraviona",
    metaDescription: "Implement high-ranking technical SEO, Answer Engine Optimization, and Generative Engine Optimization in production Next.js apps.",
    quickAnswer: "Technical SEO, AEO, and GEO combine crawlable Next.js rendering, structured FAQPage JSON-LD, direct 50-word answers, and verifiable statistical citations to win both Google SERPs and AI search citations.",
    content: `<h2>How does AEO improve search visibility?</h2><p>${bodyWords}</p><h2>How do GEO citations work?</h2><ul><li>Structured facts</li></ul><p>See our <a href="/services/technical-seo">Technical SEO services</a>.</p>`,
    tableOfContents: [
      { heading: "How does AEO improve search visibility?", anchor: "how-does-aeo-improve-search-visibility", level: 2 },
      { heading: "How do GEO citations work?", anchor: "how-do-geo-citations-work", level: 2 },
    ],
    primaryTopicCluster: "technical-seo",
    focusKeywords: ["technical seo"],
    keywords: ["aeo", "geo"],
    semanticKeywords: ["core web vitals", "structured data"],
    featuredImage: { url: "https://cdn.example.com/img.png", altText: "Technical SEO architecture diagram" },
    canonicalUrl: "https://www.kraviona.com/technical-seo/technical-seo-geo-blueprint-nextjs",
    ogTitle: "Technical SEO & GEO Blueprint",
    ogDescription: "Full engineering guide.",
    ogImage: "https://cdn.example.com/img.png",
    faqSchema: [
      { question: "What is AEO?", answer: "Answer Engine Optimization formats concise answers for snippets and voice search." },
      { question: "What is GEO?", answer: "Generative Engine Optimization increases verbatim citations in LLM search answers." },
      { question: "Does Next.js help SEO?", answer: "Server rendering ensures fast indexing and strong Core Web Vitals." },
    ],
    keyTakeaways: [
      "Place a 40-60 word quickAnswer near the top of every technical guide.",
      "Include 3+ real user FAQs rendered as FAQPage JSON-LD.",
      "Cite 2+ primary external sources and 2+ quantitative benchmarks.",
    ],
    sources: [
      { name: "Google Search Central", title: "Structured Data Guidelines", url: "https://developers.google.com/search", publisher: "Google" },
      { name: "Next.js Docs", title: "Metadata API", url: "https://nextjs.org/docs", publisher: "Vercel" },
    ],
    statistics: [
      { stat: "53% higher snippet capture", claim: "Concise 50-word answer blocks improve snippet capture.", source: "Search Study", sourceUrl: "https://example.com/study", year: 2026 },
      { stat: "2.4x LLM citations", claim: "Attributed stats increase AI citations.", source: "GEO Benchmark", sourceUrl: "https://example.com/geo", year: 2026 },
    ],
    reviewedBy: { name: "Amar Kumar", jobTitle: "Lead Technical Architect", credentialUrl: "https://www.kraviona.com/authors/amar-kumar" },
    lastReviewedAt: "2026-12-10T00:00:00.000Z",
    isNoIndex: false,
  };

  const report = auditBlogPost(fullPost);
  assert.equal(report.score, 100);
  assert.equal(report.grade, "A+");
  assert.equal(report.readyToPublish, true);
  assert.equal(report.recommendations.length, 0);
});

test("MCP protocol supports blog CRUD, guidelines, strict blog-only enforcement, and safety guards", async () => {
  const newsPost = {
    _id: "65f000000000000000000099",
    title: "Breaking Tech News Item Should Not Be Editable",
    slug: "breaking-tech-news-item",
    content: "<p>News item body</p>",
    excerpt: "Short news dispatch excerpt",
    contentType: "news",
    status: "published",
    category: { name: "News", slug: "news" },
    featuredImage: { url: "https://cdn.example.com/news.jpg", altText: "News" },
  };

  const { client } = await setupMcpPair([newsPost]);

  // 1. Check tools, resources, prompts
  const listedTools = await client.listTools();
  assert.equal(listedTools.tools.length, 8);
  const resources = await client.listResources();
  assert.equal(resources.resources.length, 2);
  const prompts = await client.listPrompts();
  assert.equal(prompts.prompts.length, 1);

  // 2. Guidelines tool returns full AEO/SEO/GEO content + fields
  const guideRes = await client.callTool({ name: "get_blog_guidelines", arguments: {} });
  const guide = parseToolJson(guideRes);
  assert.ok(guide.guidelinesMarkdown.includes("AEO"));
  assert.ok(guide.guidelinesMarkdown.includes("GEO"));
  assert.ok(guide.fieldCount >= 40);

  // 3. Categories tool returns blog categories
  const catRes = await client.callTool({ name: "list_blog_categories", arguments: {} });
  const cats = parseToolJson(catRes);
  assert.equal(cats.count, 2);

  // 4. Create blog post with reviewedBy (post-create patch) and full AEO/SEO/GEO fields
  const createRes = await client.callTool({
    name: "create_blog_post",
    arguments: {
      title: "Next.js App Router Technical SEO Guide",
      content: "<h2>Why SSR Matters</h2><p>Server rendering speeds indexing. <a href='/services/technical-seo'>SEO</a></p><h2>How FAQ Schema Works</h2><p>Structured data wins snippets.</p>",
      excerpt: "Master Next.js App Router SEO, AEO quick answers, and GEO citation optimization.",
      category: "technical-seo",
      primaryTopicCluster: "technical-seo",
      featuredImage: { url: "https://cdn.example.com/nextjs-seo.png" },
      quickAnswer: "Next.js App Router improves technical SEO by streaming semantic HTML from the server while supporting native Metadata and JSON-LD.",
      keyTakeaways: [
        "Use Metadata API for canonical URLs.",
        "Emit Article and FAQPage JSON-LD.",
        "Pair quickAnswer with 3+ keyTakeaways.",
      ],
      faqSchema: [
        { question: "Is App Router good for SEO?", answer: "Yes, server components render complete HTML." },
        { question: "How do I add FAQ schema?", answer: "Embed FAQPage JSON-LD in the page head." },
        { question: "What is GEO?", answer: "GEO optimizes content to be cited by AI engines." },
      ],
      sources: [
        { name: "Next.js Docs", title: "Metadata", url: "https://nextjs.org/docs", publisher: "Vercel" },
        { name: "Google Search", title: "SEO Starter Guide", url: "https://developers.google.com/search", publisher: "Google" },
      ],
      statistics: [
        { stat: "38% faster FCP", claim: "SSR reduces first paint latency.", source: "Web Almanac", sourceUrl: "https://almanac.httparchive.org", year: 2026 },
        { stat: "2x AI citation rate", claim: "Structured takeaways boost citations.", source: "GEO Report", sourceUrl: "https://example.com/geo", year: 2026 },
      ],
      reviewedBy: { name: "Amar Kumar", jobTitle: "Lead Architect" },
      lastReviewedAt: "2026-12-10T00:00:00.000Z",
      status: "published",
    },
  });
  const created = parseToolJson(createRes);
  assert.equal(created.success, true);
  assert.equal(created.post.contentType, "blog");
  assert.equal(created.post.reviewedBy.name, "Amar Kumar");
  assert.equal(created.post.slug, "nextjs-app-router-technical-seo-guide");

  // 5. List posts excludes news item
  const listRes = await client.callTool({ name: "list_blog_posts", arguments: {} });
  const listed = parseToolJson(listRes);
  assert.equal(listed.count, 1);
  assert.equal(listed.posts[0].slug, "nextjs-app-router-technical-seo-guide");

  // 6. Rejects reading/modifying/deleting news item
  const newsReadRes = await client.callTool({
    name: "get_blog_post",
    arguments: { id: newsPost._id },
  });
  assert.equal(newsReadRes.isError, true);

  // 7. Update title without allowSlugChange preserves published slug!
  const updateRes = await client.callTool({
    name: "update_blog_post",
    arguments: {
      targetSlug: "nextjs-app-router-technical-seo-guide",
      title: "Next.js 16 Technical SEO & AEO Guide",
    },
  });
  const updated = parseToolJson(updateRes);
  assert.equal(updated.success, true);
  assert.equal(updated.post.title, "Next.js 16 Technical SEO & AEO Guide");
  assert.equal(updated.post.slug, "nextjs-app-router-technical-seo-guide");

  // 8. Refuses slug change on published post without allowSlugChange=true
  const blockedSlugChange = await client.callTool({
    name: "update_blog_post",
    arguments: {
      id: created.id,
      slug: "completely-different-slug",
    },
  });
  assert.equal(blockedSlugChange.isError, true);

  // 9. Delete requires confirmation
  const blockedDelete = await client.callTool({
    name: "delete_blog_post",
    arguments: { id: created.id },
  });
  assert.equal(blockedDelete.isError, true);

  const deletedRes = await client.callTool({
    name: "delete_blog_post",
    arguments: { id: created.id, confirmSlug: "nextjs-app-router-technical-seo-guide" },
  });
  const deleted = parseToolJson(deletedRes);
  assert.equal(deleted.success, true);

  const afterDeleteList = parseToolJson(await client.callTool({ name: "list_blog_posts", arguments: {} }));
  assert.equal(afterDeleteList.count, 0);
});

test("Stateless Streamable HTTP app enforces auth and serves MCP JSON-RPC for Vercel", async () => {
  const { fetchImpl } = createMockBackendFetch([]);
  const app = createHttpApp({
    apiBaseUrl: "https://mock.kraviona.local/api/v1",
    fetchImpl,
    httpApiKey: "",
    oauthPublicUrl: "",
  });

  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const rootRes = await fetch(`${baseUrl}/`);
    assert.equal(rootRes.status, 200);
    const rootJson = await rootRes.json();
    assert.equal(rootJson.scope, "blog-posts-only");
    assert.equal(rootJson.mode, "stateless");

    const healthRes = await fetch(`${baseUrl}/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.status, "ok");

    // Unauthenticated /mcp must return 401
    const unauthRes = await fetch(`${baseUrl}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    assert.equal(unauthRes.status, 401);

    // Authenticated /mcp with Bearer JWT returns tools/list
    const mcpRes = await fetch(`${baseUrl}/mcp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        Authorization: "Bearer mock-super-admin-jwt",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }),
    });
    assert.equal(mcpRes.status, 200);
    const mcpJson = await mcpRes.json();
    assert.equal(mcpJson.result.tools.length, 8);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("OAuth 2.1 PKCE flow works end-to-end for Claude Custom Connector", async () => {
  const { fetchImpl } = createMockBackendFetch([]);
  const app = createHttpApp({
    apiBaseUrl: "https://mock.kraviona.local/api/v1",
    fetchImpl,
    httpApiKey: "",
    oauthPublicUrl: "http://127.0.0.1:0",
  });

  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  // Recreate app bound to actual test port so OAuth issuer matches
  await new Promise((resolve) => server.close(resolve));
  const oauthApp = createHttpApp({
    apiBaseUrl: "https://mock.kraviona.local/api/v1",
    fetchImpl,
    httpApiKey: "",
    oauthPublicUrl: baseUrl,
  });
  const oauthServer = oauthApp.listen(port, "127.0.0.1");
  await new Promise((resolve) => oauthServer.once("listening", resolve));

  try {
    // 1. 401 includes resource_metadata for OAuth discovery
    const unauthRes = await fetch(`${baseUrl}/mcp`, { method: "POST" });
    assert.equal(unauthRes.status, 401);
    const wwwAuth = unauthRes.headers.get("www-authenticate") || "";
    assert.ok(wwwAuth.includes("resource_metadata="));

    // 2. OAuth metadata endpoints respond
    const prRes = await fetch(`${baseUrl}/.well-known/oauth-protected-resource`);
    assert.equal(prRes.status, 200);
    const asRes = await fetch(`${baseUrl}/.well-known/oauth-authorization-server`);
    assert.equal(asRes.status, 200);
    const asJson = await asRes.json();
    assert.equal(asJson.client_id_metadata_document_supported, true);

    // 2b. Root POST / also works as MCP endpoint (not 404!)
    const rootPostUnauth = await fetch(`${baseUrl}/`, { method: "POST" });
    assert.equal(rootPostUnauth.status, 401);
    assert.ok((rootPostUnauth.headers.get("www-authenticate") || "").includes("resource_metadata="));

    // 3. Dynamic Client Registration (Claude callback)
    const regRes = await fetch(`${baseUrl}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_name: "Claude",
        redirect_uris: ["https://claude.ai/api/mcp/auth_callback"],
      }),
    });
    assert.equal(regRes.status, 201);
    const clientMeta = await regRes.json();
    assert.ok(clientMeta.client_id.startsWith("krav_"));

    // 4. Authorize -> redirects to /oauth/login
    const verifier = "test_pkce_code_verifier_0123456789abcdef0123456789";
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    const authUrl = new URL(`${baseUrl}/authorize`);
    authUrl.searchParams.set("client_id", clientMeta.client_id);
    authUrl.searchParams.set("redirect_uri", "https://claude.ai/api/mcp/auth_callback");
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("code_challenge", challenge);
    authUrl.searchParams.set("code_challenge_method", "S256");
    authUrl.searchParams.set("state", "xyz123");
    authUrl.searchParams.set("resource", `${baseUrl}/mcp`);

    const authRes = await fetch(authUrl.href, { redirect: "manual" });
    assert.equal(authRes.status, 302);
    const loginLoc = new URL(authRes.headers.get("location"));
    const requestToken = loginLoc.searchParams.get("request");
    assert.ok(requestToken);

    // 5. Submit Kraviona super_admin login on /oauth/login -> redirects back with code
    const loginSubmit = await fetch(`${baseUrl}/oauth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        request: requestToken,
        identifier: "admin@kraviona.com",
        password: "Secret123!",
      }),
      redirect: "manual",
    });
    assert.equal(loginSubmit.status, 302);
    const cbUrl = new URL(loginSubmit.headers.get("location"));
    assert.equal(cbUrl.origin, "https://claude.ai");
    assert.equal(cbUrl.searchParams.get("state"), "xyz123");
    const code = cbUrl.searchParams.get("code");
    assert.ok(code);

    // 6. Exchange PKCE code at /token
    const tokenRes = await fetch(`${baseUrl}/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: clientMeta.client_id,
        code,
        code_verifier: verifier,
        redirect_uri: "https://claude.ai/api/mcp/auth_callback",
        resource: `${baseUrl}/mcp`,
      }),
    });
    assert.equal(tokenRes.status, 200);
    const tokenBody = await tokenRes.json();
    assert.equal(tokenBody.access_token, "kraviona-real-jwt-123");
    assert.ok(tokenBody.refresh_token);

    // 7. Call /mcp with the OAuth access_token
    const mcpRes = await fetch(`${baseUrl}/mcp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        Authorization: `Bearer ${tokenBody.access_token}`,
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 9, method: "tools/list", params: {} }),
    });
    assert.equal(mcpRes.status, 200);
    const mcpJson = await mcpRes.json();
    assert.equal(mcpJson.result.tools.length, 8);

    // 8. CIMD OAuth client (client_id is https://... URL) also works at /authorize
    const cimdAuthUrl = new URL(`${baseUrl}/authorize`);
    cimdAuthUrl.searchParams.set("client_id", "https://claude.ai/oauth/client-metadata.json");
    cimdAuthUrl.searchParams.set("redirect_uri", "https://claude.ai/api/mcp/auth_callback");
    cimdAuthUrl.searchParams.set("response_type", "code");
    cimdAuthUrl.searchParams.set("code_challenge", challenge);
    cimdAuthUrl.searchParams.set("code_challenge_method", "S256");
    cimdAuthUrl.searchParams.set("state", "cimd1");
    cimdAuthUrl.searchParams.set("resource", baseUrl);

    const cimdRes = await fetch(cimdAuthUrl.href, { redirect: "manual" });
    assert.equal(cimdRes.status, 302);
    assert.ok((cimdRes.headers.get("location") || "").includes("/oauth/login?request="));
  } finally {
    await new Promise((resolve) => oauthServer.close(resolve));
  }
});

