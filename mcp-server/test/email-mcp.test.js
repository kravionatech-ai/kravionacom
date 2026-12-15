import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { KravionaEmailApiClient } from "../src/email-api-client.js";
import { createEmailMcpServer } from "../src/email-server.js";
import { createHttpApp } from "../src/http-app.js";

function createMockEmailBackendFetch() {
  const messages = [
    {
      _id: "65f100000000000000000001",
      messageId: "msg_inbox_1",
      conversationId: "conv_1",
      direction: "inbound",
      status: "received",
      from: { email: "client@acme.com", name: "Acme Client" },
      to: ["support@kraviona.com"],
      cc: [],
      bcc: [],
      subject: "Need Next.js and AI Automation Quote",
      bodyText: "Hi Kraviona team, we need a custom Next.js portal and AI chatbot.",
      bodyHtml: "<p>Hi Kraviona team, we need a custom Next.js portal and AI chatbot.</p>",
      receivedAt: "2026-12-14T10:00:00.000Z",
      createdAt: "2026-12-14T10:00:00.000Z",
    },
    {
      _id: "65f100000000000000000002",
      messageId: "msg_sent_1",
      conversationId: "conv_1",
      direction: "outbound",
      status: "delivered",
      from: { email: "support@kraviona.com", name: "Kraviona Support" },
      to: ["client@acme.com"],
      recipient: { email: "client@acme.com", name: "Acme Client" },
      cc: [],
      bcc: [],
      subject: "Re: Need Next.js and AI Automation Quote",
      bodyText: "Thanks! Let us book a free 30-minute consultation.",
      bodyHtml: "<p>Thanks! Let us book a free 30-minute consultation.</p>",
      sentAt: "2026-12-14T10:30:00.000Z",
      createdAt: "2026-12-14T10:30:00.000Z",
    },
    {
      _id: "65f100000000000000000003",
      messageId: "msg_failed_1",
      conversationId: "conv_2",
      direction: "outbound",
      status: "failed",
      from: { email: "support@kraviona.com", name: "Kraviona Support" },
      to: ["bounce@example.com"],
      subject: "Project Follow Up",
      bodyText: "Checking in on your project.",
      createdAt: "2026-12-13T09:00:00.000Z",
    },
  ];

  const conversations = [
    {
      _id: "65f200000000000000000001",
      conversationId: "conv_1",
      subject: "Need Next.js and AI Automation Quote",
      status: "unread",
      isArchived: false,
      source: "email",
      priority: "high",
      messageCount: 2,
      customer: { name: "Acme Client", email: "client@acme.com" },
      latestMessageSnippet: "Thanks! Let us book a free 30-minute consultation.",
      lastMessageAt: "2026-12-14T10:30:00.000Z",
    },
  ];

  let nextId = 10;

  const json = (status, body) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    });

  const fetchImpl = async (url, init = {}) => {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(/^\/api\/v1/, "");
    const method = (init.method || "GET").toUpperCase();
    const authHeader = String(init.headers?.Authorization || init.headers?.authorization || "");
    const body = init.body ? JSON.parse(init.body) : {};

    if (method === "GET" && path === "/me") {
      if (authHeader.includes("editor-token")) {
        return json(200, {
          success: true,
          user: { _id: "u_editor", name: "Editor User", role: "editor", isActive: true },
        });
      }
      if (authHeader.includes("bad-token")) {
        return json(401, { success: false, message: "Invalid token" });
      }
      return json(200, {
        success: true,
        user: { _id: "u_super", name: "Amar Kumar", role: "super_admin", isActive: true },
      });
    }

    if (method === "POST" && path === "/mcp-login") {
      if (body.identifier === "admin@kraviona.com" && body.password === "Secret123!") {
        return json(200, { success: true, accessToken: "kraviona-email-super-jwt" });
      }
      return json(401, { success: false, message: "Invalid credentials" });
    }

    if (method === "GET" && path === "/emails/stats") {
      return json(200, {
        success: true,
        data: {
          totalMessages: messages.length,
          sentCount: messages.filter((m) => m.direction === "outbound" && m.status !== "draft").length,
          receivedCount: messages.filter((m) => m.direction === "inbound").length,
          failedCount: messages.filter((m) => m.status === "failed").length,
          draftCount: messages.filter((m) => m.status === "draft").length,
          unreadConversations: conversations.filter((c) => c.status === "unread").length,
        },
      });
    }

    if (method === "GET" && path === "/emails/config") {
      return json(200, {
        success: true,
        data: { resendConfigured: true, senderIdentity: "Kraviona Support <support@kraviona.com>" },
      });
    }

    if (method === "GET" && path === "/emails/messages/received") {
      const received = messages.filter((m) => m.direction === "inbound");
      return json(200, {
        success: true,
        data: received,
        pagination: { total: received.length, page: 1, limit: 20, totalPages: 1 },
      });
    }

    if (method === "GET" && path === "/emails/messages/sent") {
      const sent = messages.filter((m) => m.direction === "outbound" && m.status !== "draft");
      return json(200, {
        success: true,
        data: sent,
        pagination: { total: sent.length, page: 1, limit: 20, totalPages: 1 },
      });
    }

    if (method === "GET" && path === "/emails/messages/drafts") {
      const drafts = messages.filter((m) => m.status === "draft");
      return json(200, {
        success: true,
        data: drafts,
        pagination: { total: drafts.length, page: 1, limit: 20, totalPages: 1 },
      });
    }

    if (method === "GET" && path === "/emails/messages/failed") {
      const failed = messages.filter((m) => m.status === "failed");
      return json(200, {
        success: true,
        data: failed,
        pagination: { total: failed.length, page: 1, limit: 20, totalPages: 1 },
      });
    }

    if (method === "GET" && path === "/emails/messages") {
      const search = (parsed.searchParams.get("search") || "").toLowerCase();
      const filtered = search
        ? messages.filter((m) => `${m.subject} ${m.bodyText}`.toLowerCase().includes(search))
        : messages;
      return json(200, {
        success: true,
        data: filtered,
        pagination: { total: filtered.length, page: 1, limit: 20, totalPages: 1 },
      });
    }

    if (method === "GET" && path.startsWith("/emails/messages/")) {
      const id = decodeURIComponent(path.replace("/emails/messages/", ""));
      const found = messages.find((m) => m._id === id || m.messageId === id);
      return found
        ? json(200, { success: true, data: found })
        : json(404, { success: false, message: "Email message not found" });
    }

    if (method === "GET" && path === "/emails/conversations") {
      return json(200, {
        success: true,
        data: conversations,
        unreadTotal: conversations.filter((c) => c.status === "unread").length,
        pagination: { total: conversations.length, page: 1, limit: 20, totalPages: 1 },
      });
    }

    if (method === "GET" && path.startsWith("/emails/conversations/")) {
      const id = decodeURIComponent(path.replace("/emails/conversations/", ""));
      const conv = conversations.find((c) => c._id === id || c.conversationId === id);
      if (!conv) return json(404, { success: false, message: "Conversation not found" });
      return json(200, {
        success: true,
        data: {
          conversation: conv,
          messages: messages.filter((m) => m.conversationId === conv.conversationId),
        },
      });
    }

    if (method === "PATCH" && path.startsWith("/emails/conversations/")) {
      const id = decodeURIComponent(path.replace("/emails/conversations/", ""));
      const conv = conversations.find((c) => c._id === id || c.conversationId === id);
      if (!conv) return json(404, { success: false, message: "Conversation not found" });
      Object.assign(conv, body);
      return json(200, { success: true, data: conv });
    }

    if (method === "POST" && /^\/emails\/conversations\/[^/]+\/reply$/.test(path)) {
      const id = decodeURIComponent(path.split("/")[3]);
      const conv = conversations.find((c) => c._id === id || c.conversationId === id);
      if (!conv) return json(404, { success: false, message: "Conversation not found" });
      const created = {
        _id: `65f1000000000000000000${++nextId}`,
        messageId: `msg_reply_${nextId}`,
        conversationId: conv.conversationId,
        direction: "outbound",
        status: "sent",
        from: { email: "support@kraviona.com" },
        to: [conv.customer.email],
        subject: `Re: ${conv.subject}`,
        bodyText: body.replyText,
        sentAt: new Date().toISOString(),
      };
      messages.push(created);
      return json(201, { success: true, data: created });
    }

    if (method === "POST" && path === "/emails/compose") {
      const created = {
        _id: `65f1000000000000000000${++nextId}`,
        messageId: `msg_sent_${nextId}`,
        conversationId: `conv_${nextId}`,
        direction: "outbound",
        status: "sent",
        from: { email: "support@kraviona.com" },
        to: body.to,
        cc: body.cc || [],
        bcc: body.bcc || [],
        subject: body.subject,
        bodyText: body.bodyText,
        sentAt: new Date().toISOString(),
      };
      messages.push(created);
      return json(201, { success: true, data: { message: created } });
    }

    if (method === "POST" && path === "/emails/drafts") {
      const draft = {
        _id: `65f1000000000000000000${++nextId}`,
        messageId: `msg_draft_${nextId}`,
        direction: "outbound",
        status: "draft",
        to: body.to || [],
        subject: body.subject || "",
        bodyText: body.bodyText || "",
      };
      messages.push(draft);
      return json(201, { success: true, data: draft });
    }

    if (method === "POST" && /^\/emails\/drafts\/[^/]+\/send$/.test(path)) {
      const id = decodeURIComponent(path.split("/")[3]);
      const draft = messages.find((m) => m._id === id && m.status === "draft");
      if (!draft) return json(404, { success: false, message: "Draft not found" });
      draft.status = "sent";
      draft.sentAt = new Date().toISOString();
      return json(200, { success: true, data: draft });
    }

    if (method === "POST" && /^\/emails\/messages\/[^/]+\/retry$/.test(path)) {
      const id = decodeURIComponent(path.split("/")[3]);
      const msg = messages.find((m) => m._id === id || m.messageId === id);
      if (!msg) return json(404, { success: false, message: "Message not found" });
      msg.status = "sent";
      return json(200, { success: true, data: msg });
    }

    return json(404, { success: false, message: `Unhandled mock route: ${method} ${path}` });
  };

  return { fetchImpl, messages, conversations };
}

test("Email MCP Server supports reading received/sent emails, threads, drafts, and sending emails", async () => {
  const { fetchImpl, messages } = createMockEmailBackendFetch();
  const clientApi = new KravionaEmailApiClient({
    apiBaseUrl: "https://mock.kraviona.local/api/v1",
    token: "kraviona-email-super-jwt",
    fetchImpl,
  });

  const mcpServer = createEmailMcpServer(clientApi);
  const client = new Client({ name: "email-mcp-test-client", version: "1.0.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([mcpServer.connect(serverTransport), client.connect(clientTransport)]);

  try {
    const tools = await client.listTools();
    assert.equal(tools.tools.length, 11);

    // 1. Read email stats
    const statsRes = await client.callTool({ name: "get_email_stats", arguments: {} });
    assert.equal(statsRes.structuredContent.stats.receivedCount, 1);
    assert.equal(statsRes.structuredContent.stats.sentCount, 2);

    // 2. Read received inbox emails
    const inboxRes = await client.callTool({
      name: "list_email_messages",
      arguments: { tab: "received" },
    });
    assert.equal(inboxRes.structuredContent.count, 1);
    assert.equal(inboxRes.structuredContent.messages[0].subject, "Need Next.js and AI Automation Quote");

    // 3. Read sent outbound emails
    const sentRes = await client.callTool({
      name: "list_email_messages",
      arguments: { tab: "sent" },
    });
    assert.equal(sentRes.structuredContent.count, 2);

    // 4. Read full single message
    const fullMsgRes = await client.callTool({
      name: "read_email_message",
      arguments: { id: "msg_inbox_1" },
    });
    assert.equal(fullMsgRes.structuredContent.from.email, "client@acme.com");

    // 5. Read thread & reply inside conversation
    const threadRes = await client.callTool({
      name: "read_email_conversation",
      arguments: { id: "conv_1" },
    });
    assert.equal(threadRes.structuredContent.messages.length, 2);

    const replyRes = await client.callTool({
      name: "reply_to_email_conversation",
      arguments: { id: "conv_1", replyText: "Scheduled for tomorrow 4 PM IST." },
    });
    assert.equal(replyRes.structuredContent.status, "replied");

    // 6. Save draft and send draft
    const draftRes = await client.callTool({
      name: "save_email_draft",
      arguments: {
        to: "partner@example.com",
        subject: "Partnership Proposal",
        bodyText: "Draft proposal text",
      },
    });
    const draftId = draftRes.structuredContent.draft.id;
    assert.ok(draftId);

    const sendDraftRes = await client.callTool({
      name: "send_email_draft",
      arguments: { draftId },
    });
    assert.equal(sendDraftRes.structuredContent.status, "sent");

    // 7. Direct compose & send email
    const composeRes = await client.callTool({
      name: "send_email",
      arguments: {
        to: ["founder@partner.io"],
        cc: ["amar@kraviona.com"],
        subject: "Kraviona Launch Update",
        bodyText: "Your platform is live!",
      },
    });
    assert.equal(composeRes.structuredContent.status, "sent");
    assert.ok(messages.some((m) => m.subject === "Kraviona Launch Update" && m.status === "sent"));
  } finally {
    await client.close();
    await mcpServer.close();
  }
});

test("Email MCP HTTP endpoint /api/email/mcp enforces super_admin auth & supports full Claude OAuth 2.1 flow", async () => {
  const { fetchImpl } = createMockEmailBackendFetch();

  const tempApp = createHttpApp({
    apiBaseUrl: "https://mock.kraviona.local/api/v1",
    fetchImpl,
    httpApiKey: "",
    oauthPublicUrl: "http://127.0.0.1:0",
  });
  const tempServer = tempApp.listen(0, "127.0.0.1");
  await new Promise((resolve) => tempServer.once("listening", resolve));
  const { port } = tempServer.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  await new Promise((resolve) => tempServer.close(resolve));

  const app = createHttpApp({
    apiBaseUrl: "https://mock.kraviona.local/api/v1",
    fetchImpl,
    httpApiKey: "",
    oauthPublicUrl: baseUrl,
  });
  const server = app.listen(port, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));

  try {
    // 1. Unauthenticated POST & GET to /api/email/mcp return 401 with email resource_metadata
    const unauthPost = await fetch(`${baseUrl}/api/email/mcp`, { method: "POST" });
    assert.equal(unauthPost.status, 401);
    const wwwAuth = unauthPost.headers.get("www-authenticate") || "";
    assert.ok(
      wwwAuth.includes(`${baseUrl}/.well-known/oauth-protected-resource/api/email/mcp`),
      `Unexpected WWW-Authenticate: ${wwwAuth}`,
    );

    const unauthGet = await fetch(`${baseUrl}/api/email/mcp`, { method: "GET" });
    assert.equal(unauthGet.status, 401);

    // 2. Email Protected Resource Metadata responds per RFC 9728
    const prMetaRes = await fetch(`${baseUrl}/.well-known/oauth-protected-resource/api/email/mcp`);
    assert.equal(prMetaRes.status, 200);
    const prMeta = await prMetaRes.json();
    assert.equal(prMeta.resource, `${baseUrl}/api/email/mcp`);
    assert.equal(prMeta.resource_name, "Kraviona Email MCP");
    assert.equal(prMeta.authorization_servers[0].replace(/\/$/, ""), baseUrl);

    // 3. Non-super_admin (editor) Bearer token is forbidden (403) on /api/email/mcp
    const editorRes = await fetch(`${baseUrl}/api/email/mcp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer editor-token",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
    });
    assert.equal(editorRes.status, 403);

    // 4. Full OAuth 2.1 DCR + PKCE authorization flow targeting resource = /api/email/mcp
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

    const verifier = "email_mcp_pkce_verifier_0123456789abcdef0123456789";
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    const authUrl = new URL(`${baseUrl}/authorize`);
    authUrl.searchParams.set("client_id", clientMeta.client_id);
    authUrl.searchParams.set("redirect_uri", "https://claude.ai/api/mcp/auth_callback");
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("code_challenge", challenge);
    authUrl.searchParams.set("code_challenge_method", "S256");
    authUrl.searchParams.set("state", "email-state-1");
    authUrl.searchParams.set("resource", `${baseUrl}/api/email/mcp`);

    const authRes = await fetch(authUrl.href, { redirect: "manual" });
    assert.equal(authRes.status, 302);
    const loginLoc = new URL(authRes.headers.get("location"));
    const requestToken = loginLoc.searchParams.get("request");
    assert.ok(requestToken);

    // Login page shows Kraviona Email MCP branding
    const loginHtmlRes = await fetch(loginLoc.href);
    const loginHtml = await loginHtmlRes.text();
    assert.ok(loginHtml.includes("Kraviona Email MCP"));
    assert.ok(loginHtml.includes("Authorize Email MCP"));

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
    const code = cbUrl.searchParams.get("code");
    assert.ok(code);

    const tokenRes = await fetch(`${baseUrl}/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: clientMeta.client_id,
        code,
        code_verifier: verifier,
        redirect_uri: "https://claude.ai/api/mcp/auth_callback",
        resource: `${baseUrl}/api/email/mcp`,
      }),
    });
    assert.equal(tokenRes.status, 200);
    const tokenBody = await tokenRes.json();
    assert.equal(tokenBody.access_token, "kraviona-email-super-jwt");

    // 5. Call POST /api/email/mcp with OAuth access token -> tools/list + read + send!
    const listRes = await fetch(`${baseUrl}/api/email/mcp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        Authorization: `Bearer ${tokenBody.access_token}`,
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 10, method: "tools/list", params: {} }),
    });
    assert.equal(listRes.status, 200);
    const listJson = await listRes.json();
    assert.equal(listJson.result.tools.length, 11);

    const sendCallRes = await fetch(`${baseUrl}/api/email/mcp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        Authorization: `Bearer ${tokenBody.access_token}`,
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 11,
        method: "tools/call",
        params: {
          name: "send_email",
          arguments: {
            to: "customer@example.com",
            subject: "Welcome from Claude Email MCP",
            bodyText: "Sent over authenticated /api/email/mcp.",
          },
        },
      }),
    });
    assert.equal(sendCallRes.status, 200);
    const sendCallJson = await sendCallRes.json();
    assert.equal(sendCallJson.result.structuredContent.status, "sent");
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
