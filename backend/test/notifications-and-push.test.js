process.env.NODE_ENV = "test";

import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import app from "../src/apps/app.js";
import config from "../src/config/config.js";
import { Auth } from "../src/models/auth/auth.models.js";
import { CommentModel } from "../src/models/blog/comment.js";
import { EmailConversation } from "../src/models/emails/index.js";
import Lead from "../src/models/leads/lead.model.js";
import { MessageModel } from "../src/models/messages/message.model.js";
import { BlogPushSubscription } from "../src/models/notifications/blog-push-subscription.model.js";
import { PostModel } from "../src/models/blog/post.model.js";

const startServer = async (t) => {
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address();
  return `http://127.0.0.1:${port}/api/v1`;
};

const signTestToken = (user) =>
  jwt.sign(
    {
      id: user._id,
      email: user.email,
      role: user.role,
      isVerified: true,
      isActive: true,
    },
    config.JWT_SECRET,
    { expiresIn: "15m" },
  );

test("Admin notification & push management endpoints require authentication (401)", async (t) => {
  const baseUrl = await startServer(t);

  for (const [method, endpoint] of [
    ["GET", "/notifications/admin"],
    ["PATCH", "/notifications/admin/read"],
    ["GET", "/push/blog/stats"],
    ["POST", "/push/blog/test"],
    ["POST", "/push/blog/send/65f000000000000000000001"],
  ]) {
    const res = await fetch(`${baseUrl}${endpoint}`, { method });
    assert.equal(res.status, 401, `Expected 401 for ${method} ${endpoint}`);
  }
});

test("Admin notifications enforce role boundaries and aggregate unread emails, messages, leads & comments", async (t) => {
  const baseUrl = await startServer(t);

  const superAdmin = {
    _id: "65f000000000000000000011",
    email: "super@kraviona.com",
    role: "super_admin",
    isActive: true,
    isVerified: true,
  };
  const editorUser = {
    _id: "65f000000000000000000012",
    email: "editor@kraviona.com",
    role: "editor",
    isActive: true,
    isVerified: true,
  };

  let activeUser = superAdmin;
  const origAuthFindById = Auth.findById;
  const origCommentCount = CommentModel.countDocuments;
  const origCommentFind = CommentModel.find;
  const origPushCount = BlogPushSubscription.countDocuments;
  const origMsgCount = MessageModel.countDocuments;
  const origMsgFind = MessageModel.find;
  const origMsgUpdate = MessageModel.findByIdAndUpdate;
  const origMsgUpdateMany = MessageModel.updateMany;
  const origEmailCount = EmailConversation.countDocuments;
  const origEmailFind = EmailConversation.find;
  const origEmailUpdateMany = EmailConversation.updateMany;
  const origLeadCount = Lead.countDocuments;
  const origLeadFind = Lead.find;

  t.after(() => {
    Auth.findById = origAuthFindById;
    CommentModel.countDocuments = origCommentCount;
    CommentModel.find = origCommentFind;
    BlogPushSubscription.countDocuments = origPushCount;
    MessageModel.countDocuments = origMsgCount;
    MessageModel.find = origMsgFind;
    MessageModel.findByIdAndUpdate = origMsgUpdate;
    MessageModel.updateMany = origMsgUpdateMany;
    EmailConversation.countDocuments = origEmailCount;
    EmailConversation.find = origEmailFind;
    EmailConversation.updateMany = origEmailUpdateMany;
    Lead.countDocuments = origLeadCount;
    Lead.find = origLeadFind;
  });

  const chain = (docs) => ({
    select() { return this; },
    sort() { return this; },
    limit() { return this; },
    async lean() { return docs; },
  });

  Auth.findById = () => ({
    select: async () => activeUser,
  });
  CommentModel.countDocuments = async () => 1;
  CommentModel.find = () =>
    chain([{ _id: "c1", authorName: "Reader", postSlug: "seo-guide", comment: "Helpful!", createdAt: new Date("2026-12-15T10:00:00Z") }]);
  BlogPushSubscription.countDocuments = async () => 14;
  MessageModel.countDocuments = async () => 2;
  MessageModel.find = () =>
    chain([{ _id: "m1", firstName: "Rahul", lastName: "Sen", email: "rahul@example.com", subject: "Website Quote", message: "Need Next.js site", createdAt: new Date("2026-12-15T11:00:00Z") }]);
  EmailConversation.countDocuments = async () => 3;
  EmailConversation.find = () =>
    chain([{ _id: "e1", conversationId: "conv_1", customer: { name: "Neha" }, subject: "SEO Audit Inquiry", latestMessageSnippet: "Looking for an audit", lastMessageAt: new Date("2026-12-15T12:00:00Z") }]);
  Lead.countDocuments = async () => 1;
  Lead.find = () =>
    chain([{ _id: "l1", name: "Vikram", company: "FinEdge", service: "AI Automation", createdAt: new Date("2026-12-15T10:30:00Z") }]);

  let markAllCalled = false;
  let markSingleMsgId = null;
  MessageModel.updateMany = async () => {
    markAllCalled = true;
    return { modifiedCount: 2 };
  };
  EmailConversation.updateMany = async () => ({ modifiedCount: 3 });
  MessageModel.findByIdAndUpdate = async (id) => {
    markSingleMsgId = id;
    return { _id: id, status: "read" };
  };

  // 1. Super admin sees combined counts & sorted items
  const superToken = signTestToken(superAdmin);
  const superRes = await fetch(`${baseUrl}/notifications/admin`, {
    headers: { Authorization: `Bearer ${superToken}` },
  });
  assert.equal(superRes.status, 200);
  const superJson = await superRes.json();
  assert.equal(superJson.data.summary.unreadMessages, 2);
  assert.equal(superJson.data.summary.unreadEmails, 3);
  assert.equal(superJson.data.summary.newLeads, 1);
  assert.equal(superJson.data.summary.pendingComments, 1);
  assert.equal(superJson.data.summary.totalUnread, 7);
  assert.equal(superJson.data.summary.pushSubscribers, 14);
  assert.equal(superJson.data.items[0].type, "email");

  // 2. Mark single & mark all work for super_admin
  const singleMark = await fetch(`${baseUrl}/notifications/admin/read`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${superToken}`,
    },
    body: JSON.stringify({ action: "single", type: "message", id: "m1" }),
  });
  assert.equal(singleMark.status, 200);
  assert.equal(markSingleMsgId, "m1");

  const markAll = await fetch(`${baseUrl}/notifications/admin/read`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${superToken}`,
    },
    body: JSON.stringify({ action: "mark_all" }),
  });
  assert.equal(markAll.status, 200);
  assert.equal(markAllCalled, true);

  // 3. Editor only sees comments (no private inbox/leads) and cannot mark inbox read
  activeUser = editorUser;
  const editorToken = signTestToken(editorUser);
  const editorRes = await fetch(`${baseUrl}/notifications/admin`, {
    headers: { Authorization: `Bearer ${editorToken}` },
  });
  assert.equal(editorRes.status, 200);
  const editorJson = await editorRes.json();
  assert.equal(editorJson.data.summary.unreadMessages, 0);
  assert.equal(editorJson.data.summary.unreadEmails, 0);
  assert.equal(editorJson.data.summary.newLeads, 0);
  assert.equal(editorJson.data.summary.pendingComments, 1);
  assert.equal(editorJson.data.items.every((i) => i.type === "comment"), true);

  const editorMark = await fetch(`${baseUrl}/notifications/admin/read`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${editorToken}`,
    },
    body: JSON.stringify({ action: "mark_all" }),
  });
  assert.equal(editorMark.status, 403);
});

test("Blog Push subscribe rejects untrusted hosts and admin stats/trigger endpoints validate inputs", async (t) => {
  const baseUrl = await startServer(t);

  const badSub = await fetch(`${baseUrl}/push/blog/subscribe`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      subscription: {
        endpoint: "https://evil.example.com/push/123",
        keys: { p256dh: "abc", auth: "def" },
      },
    }),
  });
  assert.equal(badSub.status, 400);

  const origAuthFindById = Auth.findById;
  const origPostFindById = PostModel.findById;
  t.after(() => {
    Auth.findById = origAuthFindById;
    PostModel.findById = origPostFindById;
  });

  const superAdmin = {
    _id: "65f000000000000000000011",
    email: "super@kraviona.com",
    role: "super_admin",
    isActive: true,
    isVerified: true,
  };
  Auth.findById = () => ({ select: async () => superAdmin });
  PostModel.findById = () => ({
    lean: async () => ({
      _id: "65f000000000000000000099",
      title: "Draft Guide",
      slug: "draft-guide",
      status: "draft",
    }),
  });

  const superToken = signTestToken(superAdmin);
  const draftPush = await fetch(`${baseUrl}/push/blog/send/65f000000000000000000099`, {
    method: "POST",
    headers: { Authorization: `Bearer ${superToken}` },
  });
  assert.equal(draftPush.status, 400);
});

test("CAPTCHA is required only on unauthenticated (without-login) requests and skipped for authenticated sessions", async (t) => {
  const baseUrl = await startServer(t);

  const origLeadCreate = Lead.create;
  t.after(() => {
    Lead.create = origLeadCreate;
  });

  let createdPayloads = [];
  Lead.create = async (payload) => {
    createdPayloads.push(payload);
    return { _id: "65f000000000000000000777", ...payload };
  };

  // 1. Unauthenticated /leads and /messages without CAPTCHA fail with 400 CAPTCHA_REQUIRED
  const unauthLead = await fetch(`${baseUrl}/leads`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Visitor",
      email: "visitor@example.com",
      phone: "9999999999",
      subject: "Need site",
      message: "Interested in web dev",
    }),
  });
  assert.equal(unauthLead.status, 400);
  const unauthLeadJson = await unauthLead.json();
  assert.equal(unauthLeadJson.code, "CAPTCHA_REQUIRED");

  const unauthMsg = await fetch(`${baseUrl}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      firstName: "Visitor",
      email: "visitor@example.com",
      message: "Hello Kraviona team",
    }),
  });
  assert.equal(unauthMsg.status, 400);
  assert.equal((await unauthMsg.json()).code, "CAPTCHA_REQUIRED");

  // 2. Unauthenticated /admin/leads rejects with 401
  const unauthAdminLead = await fetch(`${baseUrl}/admin/leads`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  assert.equal(unauthAdminLead.status, 401);

  // 3. Authenticated super_admin via cookie or Bearer skips CAPTCHA on /admin/leads & /leads
  const superToken = signTestToken({
    _id: "65f000000000000000000011",
    email: "super@kraviona.com",
    role: "super_admin",
  });

  const adminLeadRes = await fetch(`${baseUrl}/admin/leads`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: `accessToken=${superToken}`,
    },
    body: JSON.stringify({
      name: "Alok World",
      email: "alokworld2018@gmail.com",
      phone: "+91 9876543210",
      subject: "Website Development",
      message: "Website Development Phase completed.",
      status: "Won",
      notes: "Admin note saved",
      budget: "6k to 12k",
    }),
  });
  assert.equal(adminLeadRes.status, 201);
  assert.equal(createdPayloads[0].status, "Won");
  assert.equal(createdPayloads[0].notes, "Admin note saved");

  const directAuthLead = await fetch(`${baseUrl}/leads`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${superToken}`,
    },
    body: JSON.stringify({
      name: "Direct Admin Lead",
      email: "lead2@example.com",
      phone: "+91 9876543210",
      subject: "SEO",
      message: "Need SEO audit",
    }),
  });
  assert.equal(directAuthLead.status, 201);

  // 4. /login ALWAYS requires CAPTCHA even if a cookie happens to exist
  const loginRes = await fetch(`${baseUrl}/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: `accessToken=${superToken}`,
    },
    body: JSON.stringify({
      identifier: "super@kraviona.com",
      password: "Password123!",
    }),
  });
  assert.equal(loginRes.status, 400);
  assert.equal((await loginRes.json()).code, "CAPTCHA_REQUIRED");
});
