import { readdirSync } from "node:fs";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import { request } from "node:http";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { Auth } from "../src/models/auth/auth.models.js";
import { Page } from "../src/models/pages/page.model.js";
import { instantWebsitePageSeed } from "../src/data/seedInstantWebsitePage.js";

const mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 90000 } });
const env = {
  ...process.env, NODE_ENV: "production", PORT: "39471", HOSTNAME: "127.0.0.1",
  DB_NAME: "integration", MONGO_URI: mongo.getUri(), JWT_SECRET: randomUUID(),
  JWT_REFRESH_SECRET: randomUUID(), MCP_HTTP_API_KEY: randomUUID(),
  RESEND_API_KEY: "", FRONTEND_REVALIDATE_URL: "", CLOUDINARY_CLOUD_NAME: "",
};
const child = spawn(process.execPath, ["../frontend/.next/standalone/frontend/server.js"], {
  env, windowsHide: true, stdio: "inherit",
});
const call = (path, headers = {}, body) => new Promise((resolve, reject) => {
  const req = request({ hostname: "127.0.0.1", port: env.PORT, path, headers: { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36", ...headers },
    method: body ? "POST" : "GET", timeout: 30000 }, res => {
    let text = "";
    res.on("data", chunk => text += chunk);
    res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, text }));
  });
  req.on("error", reject);
  req.on("timeout", () => req.destroy(new Error("Timeout " + path)));
  req.end(body);
});

try {
  await mongoose.connect(env.MONGO_URI, { dbName: env.DB_NAME });
  const user = await Auth.create({ name: "Test Admin", username: "testadmin", email: "admin@example.org",
    phone: "9000000001", role: "admin", isVerified: true });
  const cookie = "accessToken=" + jwt.sign({ id: String(user._id), role: "admin", isActive: true }, env.JWT_SECRET, { expiresIn: "2m" });
  for (let i = 0; i < 120; i++) {
    if (child.exitCode !== null) throw Error("Standalone exited");
    if (await call("/admin/login").catch(() => null)) break;
    await delay(500);
  }
  const errors = [];
  const pages = readdirSync("../frontend/app/(admin)/admin", { recursive: true })
    .map(file => file.replaceAll("\\", "/"))
    .filter(file => file.endsWith("/page.js") || file.endsWith("/page.jsx"))
    .map(file => "/admin/" + file.replace(/\/page\.jsx?$/, "").replace(/\[\w+\]/, "65f000000000000000000001"));
  assert.ok(pages.length >= 35);
  for (const [path, status, headers, body] of [
    ["/", 200], ["/admin/login", 200], ["/admin", 307], ["/admin/dashboard", 307, { cookie: "adminSession=1" }],
    ["/admin/posts", 307, { cookie }], ["/admin/posts", 307],
    ["/uploads/images/file-1782538816356-488975369.png", 200],
    ["/api/v1/uploads/images/file-1782538816356-488975369.png", 200],
    ["/.well-known/ard.json", 200],
    ...["/admin-assets/brand-logo.png", "/admin-assets/full-logo.webp", "/admin-assets/full-logo-light.webp",
      "/admin-assets/full-logo.png", "/logo.png", "/images/blog-default.jpg"].map(path => [path, 200]),
    ...pages.map(page => [page, 200, { cookie }]),
    ["/api/admin/me", 200, { cookie }], ["/api-docs", 200], ["/health", 200], ["/api/v1/users", 401], ["/api/v1/captcha", 200],
    ["/api/assistant/chat", 200], ["/api/assistant/tts", 200], ["/api/revalidate", 401],
    ["/api/search?q=website", 200], ["/api/search/suggestions?q=website", 200],
    ["/api/search/track", 400, { "content-type": "application/json" }, "{}"],
    ["/dashboard", 307, { host: "admin.kraviona.com" }], ["/", 200, { host: "api.kraviona.com" }],
    ["/", 200, { host: "api.kraviona.com", "x-forwarded-proto": "https" }],
    ["/", 200, { host: "mcp.kraviona.com" }],
    ["/", 200, { host: "mcp.kraviona.com", "x-forwarded-proto": "https" }],
    ["/api/email/health", 200],
    ["/mcp", 401], ["/api/email/mcp", 401],
    ...["/api/mcp", "/email/mcp", "/api/email/mcp"].map(path => [path, 200, {
      "content-type": "application/json", accept: "application/json, text/event-stream", "x-api-key": env.MCP_HTTP_API_KEY,
    }, JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" })]),
  ]) {
    const res = await call(path, headers, body);
    const label = (headers?.host || "") + path + " " + res.status;
    if (/\.(png|webp|jpg)$/.test(path) && !res.headers["content-type"]?.startsWith("image/")) errors.push(label + " missing image");
    process.stdout.write(label + "\n");
    if (path === "/admin" && !res.headers.location?.endsWith("/admin/login")) errors.push("Wrong login redirect");
    if (path === "/admin/posts" && !res.headers.location?.endsWith(headers?.cookie ? "/admin/blog" : "/admin/login")) errors.push("Wrong posts redirect");
    if (res.status !== status || (body && path.endsWith("/mcp") && !res.text.includes(path.includes("email") ? "send_email" : "list_blog_posts"))) errors.push(label + " " + res.text.slice(0, 180));
  }
  assert.deepEqual(errors, []);
  const { slug, canonical } = instantWebsitePageSeed;
  const path = "/" + slug;
  const initial = await call(path);
  assert.equal(initial.status, 200);
  assert.ok(initial.text.includes('rel="canonical" href="' + canonical + '"'));
  assert.match(initial.text, /<h1[^>]*>Instant Website Development &amp; Deployment/);
  const page = await Page.create({ slug, title: "Custom web service", status: "published" });
  const published = await call(path);
  assert.equal(published.status, 200);
  assert.match(published.text, /<h1[^>]*>Custom web service<\/h1>/);
  await Page.updateOne({ _id: page._id }, { status: "draft" });
  assert.equal((await call("/api/v1/pages/" + slug)).status, 404);
  const draft = await call(path);
  assert.doesNotMatch(draft.text, /Custom web service/);
  assert.ok(draft.status === 404 || draft.text.includes("NEXT_HTTP_ERROR_FALLBACK;404"));
} finally {
  child.kill();
  await mongoose.disconnect();
  await mongo.stop();
}



