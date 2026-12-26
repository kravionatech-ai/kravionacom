import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { dispatch } from "../src/dispatch.js";

test("admin cookies, role enforcement, category and planner CRUD", async t => {
  const mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 90000 } });
  t.after(async () => { await mongoose.disconnect(); await mongo.stop(); });
  Object.assign(process.env, {
    NODE_ENV: "test", TEST_WITH_DB: "true", DB_NAME: "integration",
    JWT_SECRET: randomUUID(), JWT_REFRESH_SECRET: randomUUID(), MONGO_URI: mongo.getUri(),
    RESEND_API_KEY: "", CLOUDINARY_CLOUD_NAME: "", FRONTEND_REVALIDATE_URL: "",
  });
  globalThis.fetch = async () => Response.json({ success: true });
  const { default: app } = await import("../src/apps/app.js");
  const { Auth } = await import("../src/models/auth/auth.models.js");
  const { default: connect } = await import("../src/config/db.js");
  await connect();
  const password = "Ab1!" + randomUUID().replaceAll("-", "");
  const user = await Auth.create({ name: "Test Admin", username: "testadmin", email: "admin@example.org",
    phone: "9000000001", password: await bcrypt.hash(password, 4), role: "admin", isVerified: true });
  let cookie = "";
  async function call(method, path, data, expected = 200) {
    const url = "/api/v1/" + path;
    const response = await dispatch(app, new Request("http://localhost" + url, {
      method, headers: { "content-type": "application/json", "x-test-bypass-captcha": "true", cookie },
      body: JSON.stringify(data),
    }), url);
    const value = await response.json();
    assert.equal(response.status, expected, method + " " + path + " " + value.message);
    if (response.headers.has("set-cookie")) {
      const cookies = response.headers.getSetCookie();
      assert.ok(cookies.every(c => c.includes("HttpOnly")));
      cookie = cookies.map(c => c.split(";")[0]).join("; ");
    }
    return value;
  }
  await call("GET", "me", undefined, 401);
  await call("POST", "login", { identifier: user.email, password });
  assert.match(cookie, /refreshToken=/);
  await call("GET", "me");
  await call("POST", "auth/refresh", {});
  const cat = { name: "Testing", description: "Test category for integration", slug: "testing" };
  const created = await call("POST", "create-category", cat, 201);
  const path = "category/" + created.data._id;
  await call("GET", path);
  await call("PUT", path, { ...cat, name: "Updated" });
  const content = "This is an isolated integration test for publishing, editing and removing website content. ".repeat(3);
  const title = "Example integration test";
  const common = { title, description: content, slug: "integration-example" };
  const cases = [
    ["admin/services", common, { title: "Updated test service" }],
    ["admin/projects", common, { title: "Updated project" }],
    ["admin/pages", { ...common, content }, { title: "Updated page" }],
    ["admin/careers", { jobTitle: title, slug: common.slug, summary: content, content, department: "Engineering" }, { jobTitle: "Updated opening" }],
    ["admin/events", { title }, { title: "Updated event" }],
    ["admin/redirects", { source: "/from", destination: "/to" }, { destination: "/updated" }, "PUT"],
    ["team", { name: "Sample Member", designation: "Developer" }, { designation: "Senior Developer" }],
    ["users", { name: "Sample User", email: "sample@example.org", username: "sampleuser", phone: "9000000002", password }, { name: "Updated User" }],
    ["planner/keywords", { keyword: "sample phrase" }, { notes: "Updated" }],
    ["admin/leads", { name: "Sample Lead", phone: "9000000004", email: "lead@example.org", subject: "Integration", message: content }, { subject: "Updated lead" }],
  ];
  for (const [route, payload, patch, method = "PATCH"] of cases) {
    await t.test(route, async () => {
      const created = await call("POST", route, payload, 201);
      const record = created.data || created.keyword || created.event;
      const list = route === "admin/leads" ? "leads" : route;
      const id = record._id || record.id;
      assert.ok(id);
      await call("GET", list);
      await call(method, list + "/" + id, { ...payload, ...patch });
      await call("DELETE", list + "/" + id);
    });
  }
  await t.test("settings, subscribers and email drafts", async () => {
    await call("PUT", "admin/settings/seoSettings", { value: { siteTitleDefault: title } });
    await call("GET", "admin/settings/seoSettings");
    const subscriber = await call("POST", "newslatter", { email: "subscriber@example.org" }, 201);
    await call("GET", "newslatter");
    await call("DELETE", "newslatter/" + subscriber.data._id);
    const draft = { subject: title, bodyText: content, to: "draft@example.org" };
    const saved = await call("POST", "emails/drafts", draft, 201);
    const id = saved.data._id;
    await call("PATCH", "emails/drafts/" + id, { ...draft, subject: "Changed" });
    await call("GET", "emails/messages/" + id);
    await call("DELETE", "emails/messages/" + id);
  });
  await t.test("media upload and delete", async () => {
    const body = new FormData();
    body.set("file", new Blob(["example"], { type: "text/plain" }), "example.txt");
    const path = "/api/v1/media/upload";
    const response = await dispatch(app, new Request("http://localhost" + path, {
      method: "POST", body, headers: { host: "localhost", cookie },
    }), path);
    const result = await response.json();
    assert.equal(response.status, 201, result.message);
    await call("GET", "media/me");
    await call("DELETE", "media/" + result.data[0]._id);
  });
  await t.test("message inbox", async () => {
    const { MessageModel } = await import("../src/models/messages/message.model.js");
    const message = { firstName: "Test", lastName: "User", email: "sender@example.org", subject: title, message: content, phone: "9000000003" };
    await call("POST", "admin/messages", message, 201);
    const record = await MessageModel.findOne({ email: message.email });
    await call("GET", "messages/" + record._id);
    await call("PATCH", "messages/" + record._id, { subject: "Changed" });
    await call("DELETE", "messages/" + record._id);
  });
  await t.test("blog posts", async () => {
    const post = await call("POST", "create-post", {
      title, content, excerpt: content.slice(0, 100), primaryTopicCluster: "Integration",
      status: "draft", category: "testing", featuredImage: { url: "https://example.org/image.webp" },
    }, 201);
    const id = post.data._id;
    await call("GET", "private/post/" + id);
    await call("PATCH", "post/" + id, { title: "Updated integration test" });
    const { CommentModel } = await import("../src/models/blog/comment.js");
    const comment = await CommentModel.create({ postID: id, postSlug: post.data.slug, authorName: "Test", email: "poster@example.org", comment: content });
    await call("GET", "comments");
    await call("PATCH", "comments/" + comment._id, { status: "pending" });
    await call("DELETE", "comments/" + comment._id);
    await call("DELETE", "post/" + id);
  });
  await call("DELETE", path);
  const plan = await call("POST", "planner/items", { title: "Integration", plannedDate: "2027-01-12" }, 201);
  const item = "planner/items/" + plan.item._id;
  await call("GET", item);
  await call("PATCH", item, { title: "Updated" });
  await call("DELETE", item);
  for (const role of ["editor", "super_admin", "user"]) {
    await Auth.updateOne({ _id: user._id }, { role });
    await call("GET", "users", undefined, 403);
    await call("POST", "login", { identifier: user.email, password });
    const profile = await call("GET", "me");
    assert.equal(profile.data.role, role);
    assert.equal(profile.data._id, String(user._id));
    await call("GET", "users", undefined, 403);
  }
});


