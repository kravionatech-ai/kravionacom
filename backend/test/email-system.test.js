import test from "node:test";
import assert from "node:assert/strict";
import { Webhook } from "svix";
import {
  escapeHtml,
  buildContactFormNotificationHtml,
  buildCustomerAcknowledgmentHtml,
  buildAdminReplyHtml,
  buildNewInquiryNotificationHtml,
  buildEmailFailureNotificationHtml,
} from "../src/services/email/emailTemplates.js";
import {
  sanitizeEmailHtml,
  stripHtmlToText,
  normalizeAddressList,
  generateUniqueId,
  dispatchAndRecordOutboundEmail,
  processWebhookPayload,
  handleInboundEmailEvent,
} from "../src/services/email/emailService.js";
import { parseEmailIdentity } from "../src/services/email/resendClient.js";
import { EmailMessage, EmailConversation, EmailWebhookEvent } from "../src/models/emails/index.js";
import mongoose from "mongoose";
import config from "../src/config/config.js";
import { createFormRateLimiter } from "../src/middleware/rateLimiter.js";

test("escapeHtml safely escapes HTML special characters to prevent injection", () => {
  const unsafe = '<script>alert("XSS & danger")</script>\'test\'';
  const safe = escapeHtml(unsafe);
  assert.equal(safe.includes("<script>"), false);
  assert.equal(safe.includes("&lt;script&gt;"), true);
  assert.equal(safe.includes("&amp;"), true);
  assert.equal(safe.includes("&quot;"), true);
  assert.equal(safe.includes("&#039;"), true);
});

test("buildContactFormNotificationHtml contains Kraviona branding and visitor details", () => {
  const html = buildContactFormNotificationHtml({
    messageId: "MSG-20261024-TEST",
    name: "Amar Kumar",
    email: "amar@example.com",
    phone: "+91 98765 43210",
    subject: "Next.js Architecture Consultation",
    message: "Need help building high performance web application.",
    source: "Website Contact Form",
  });

  assert.equal(html.includes("KRAVIONA"), true);
  assert.equal(html.includes("Amar Kumar"), true);
  assert.equal(html.includes("amar@example.com"), true);
  assert.equal(html.includes("+91 98765 43210"), true);
  assert.equal(html.includes("MSG-20261024-TEST"), true);
  assert.equal(html.includes("View & Reply in Super Admin Panel"), true);
});

test("buildCustomerAcknowledgmentHtml includes reference ID and confirmation", () => {
  const html = buildCustomerAcknowledgmentHtml({
    name: "Amar Kumar",
    messageId: "MSG-ACK-12345",
    subject: "Full-Stack Project",
    message: "Hello team, let's connect.",
  });

  assert.equal(html.includes("Thank You, Amar!"), true);
  assert.equal(html.includes("MSG-ACK-12345"), true);
  assert.equal(html.includes("Book a Free 30-Min Strategy Call"), true);
});

test("buildAdminReplyHtml formats response with original context", () => {
  const html = buildAdminReplyHtml({
    customerName: "Priya Sharma",
    replyBody: "<p>Thank you for reaching out. We can deliver this within 2 weeks.</p>",
    originalSubject: "Timeline inquiry",
    originalMessage: "What is your typical turnaround time?",
    adminName: "Kraviona Technical Support",
  });

  assert.equal(html.includes("Priya Sharma"), true);
  assert.equal(html.includes("Kraviona Technical Support"), true);
  assert.equal(html.includes("What is your typical turnaround time?"), true);
  assert.equal(html.includes("Re: Timeline inquiry"), true);
});

test("buildNewInquiryNotificationHtml formats service lead details", () => {
  const html = buildNewInquiryNotificationHtml({
    inquiryId: "LEAD-101",
    name: "Rohit Verma",
    email: "rohit@acme.com",
    phone: "+91 98111 22334",
    service: "AI Automation",
    budget: "₹1,50,000+",
    company: "Acme Corp",
    message: "Automate lead qualification and sync with CRM.",
    sourceUrl: "https://www.kraviona.com/services/ai-automation",
  });

  assert.equal(html.includes("Rohit Verma"), true);
  assert.equal(html.includes("AI Automation"), true);
  assert.equal(html.includes("Acme Corp"), true);
  assert.equal(html.includes("LEAD-101"), true);
});

test("buildEmailFailureNotificationHtml formats failure alert", () => {
  const html = buildEmailFailureNotificationHtml({
    messageId: "MSG-FAIL-1",
    recipient: "client@nonexistent.domain",
    subject: "Proposal",
    errorMessage: "550 User unknown",
  });

  assert.equal(html.includes("Email Delivery Failed"), true);
  assert.equal(html.includes("client@nonexistent.domain"), true);
  assert.equal(html.includes("550 User unknown"), true);
});

test("sanitizeEmailHtml removes malicious scripts and event handlers while preserving safe tags", () => {
  const malicious = `
    <p>Legitimate paragraph <b>bold</b>.</p>
    <script>alert("hack")</script>
    <img src="https://example.com/logo.png" onload="alert('hack')" />
    <iframe src="http://evil.com"></iframe>
    <a href="javascript:alert(1)">Click here</a>
  `;

  const clean = sanitizeEmailHtml(malicious);
  assert.equal(clean.includes("<script>"), false);
  assert.equal(clean.includes("<iframe>"), false);
  assert.equal(clean.includes("onload"), false);
  assert.equal(clean.includes("javascript:"), false);
  assert.equal(clean.includes("<p>Legitimate paragraph"), true);
  assert.equal(clean.includes("<b>bold</b>"), true);
  assert.equal(clean.includes("https://example.com/logo.png"), true);
});

test("generateUniqueId generates properly prefixed, unique identifiers", () => {
  const id1 = generateUniqueId("MSG");
  const id2 = generateUniqueId("MSG");
  const cnvId = generateUniqueId("CNV");

  assert.equal(id1.startsWith("MSG-"), true);
  assert.equal(cnvId.startsWith("CNV-"), true);
  assert.notEqual(id1, id2);
});

test("createFormRateLimiter catches honeypots and limits rapid repeated submissions", () => {
  const limiter = createFormRateLimiter({
    windowMs: 60000,
    maxSubmissions: 2,
  });

  let honeypotAccepted = false;
  const mockReqHoneypot = {
    body: { _hp: "bot-payload", email: "bot@spam.com" },
    headers: { "x-forwarded-for": "192.168.1.100" },
  };
  const mockResHoneypot = {
    status(code) {
      assert.equal(code, 200);
      return this;
    },
    json(data) {
      honeypotAccepted = data.success === true;
      return this;
    },
  };

  limiter(mockReqHoneypot, mockResHoneypot, () => {});
  assert.equal(honeypotAccepted, true);

  // Normal request 1
  let nextCalls = 0;
  const mockReq1 = {
    body: {},
    headers: { "x-forwarded-for": "10.0.0.5" },
  };
  limiter(mockReq1, {}, () => { nextCalls++; });
  assert.equal(nextCalls, 1);

  // Normal request 2
  limiter(mockReq1, {}, () => { nextCalls++; });
  assert.equal(nextCalls, 2);

  // Normal request 3 (should be rate-limited to HTTP 429)
  let rateLimited = false;
  const mockResBlocked = {
    status(code) {
      if (code === 429) rateLimited = true;
      return this;
    },
    json(data) {
      assert.equal(data.success, false);
      return this;
    },
  };
  limiter(mockReq1, mockResBlocked, () => { nextCalls++; });
  assert.equal(rateLimited, true);
  assert.equal(nextCalls, 2);
});

test("Svix webhook signing and verification mechanism", () => {
  // Generate test Svix secret
  const secret = "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw";
  const wh = new Webhook(secret);

  const payload = JSON.stringify({
    type: "email.delivered",
    created_at: new Date().toISOString(),
    data: {
      email_id: "resend_test_12345",
      to: ["customer@example.com"],
    },
  });

  const msgId = "msg_test_001";
  const timestamp = new Date();
  const signature = wh.sign(msgId, timestamp, payload);

  const headers = {
    "svix-id": msgId,
    "svix-timestamp": Math.floor(timestamp.getTime() / 1000).toString(),
    "svix-signature": signature,
  };

  // Verification succeeds without throwing when signature matches
  assert.doesNotThrow(() => {
    wh.verify(payload, headers);
  });

  // Verification throws when signature or payload is tampered
  assert.throws(() => {
    wh.verify(payload + "tampered", headers);
  });
});

test("parseEmailIdentity, normalizeAddressList, and stripHtmlToText handle real email formats", () => {
  assert.deepEqual(parseEmailIdentity('Kraviona Support <Support@Kraviona.com>'), {
    name: "Kraviona Support",
    email: "support@kraviona.com",
  });
  assert.deepEqual(
    normalizeAddressList("Alice@example.com, Bob <bob@example.com>; alice@example.com, invalid"),
    ["alice@example.com", "bob@example.com"]
  );
  assert.equal(stripHtmlToText("<p>Hello <b>World</b></p><br><p>Line 2</p>"), "Hello World\n\nLine 2");
});

test("sanitizeEmailHtml enforces safe links and strips CSS expressions", () => {
  const dirty = '<a href="https://kraviona.com" style="color:expression(alert(1))">Visit</a>';
  const clean = sanitizeEmailHtml(dirty);
  assert.equal(clean.includes('rel="noopener noreferrer"'), true);
  assert.equal(clean.includes('target="_blank"'), true);
  assert.equal(clean.includes("expression("), false);
});

test("EmailMessage schema supports drafts, CC/BCC, delivery timestamps, and all statuses", async () => {
  const draft = new EmailMessage({
    messageId: "DRF-TEST-1",
    conversationId: "CNV-TEST-1",
    direction: "outbound",
    sender: { name: "Admin", email: "support@kraviona.com" },
    recipient: { name: "Client", email: "client@example.com" },
    to: ["client@example.com"],
    cc: ["cc@example.com"],
    bcc: ["bcc@example.com"],
    subject: "Draft Subject",
    bodyText: "Draft body",
    status: "draft",
    deliveredAt: null,
  });

  await assert.doesNotReject(draft.validate());
  assert.deepEqual(draft.cc, ["cc@example.com"]);
  assert.deepEqual(draft.bcc, ["bcc@example.com"]);

  for (const status of ["draft", "received", "queued", "sent", "delivered", "delivery_delayed", "failed", "bounced", "complained"]) {
    draft.status = status;
    await assert.doesNotReject(draft.validate());
  }
});

test("processWebhookPayload handles all delivery statuses, deduplicates events, and updates timestamps", async () => {
  const originalReadyState = Object.getOwnPropertyDescriptor(mongoose.connection, "readyState");
  const originalSecret = config.RESEND_WEBHOOK_SECRET;
  const originalWebhookFindOne = EmailWebhookEvent.findOne;
  const originalWebhookCreate = EmailWebhookEvent.create;
  const originalMsgFindOne = EmailMessage.findOne;

  const testSecret = "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw";
  config.RESEND_WEBHOOK_SECRET = testSecret;
  Object.defineProperty(mongoose.connection, "readyState", { value: 1, configurable: true });

  const processedIds = new Set();
  const mockMessage = {
    messageId: "OUT-TEST-1",
    conversationId: "CNV-TEST-1",
    direction: "outbound",
    resendEmailId: "re_email_123",
    sender: { email: "support@kraviona.com" },
    recipient: { email: "client@example.com" },
    subject: "Test",
    status: "sent",
    errorMessage: "",
    deliveredAt: null,
    failedAt: null,
    deliveryEvents: [],
    async save() { return this; },
  };

  EmailWebhookEvent.findOne = async ({ eventId }) => (processedIds.has(eventId) ? { eventId } : null);
  EmailWebhookEvent.create = async ({ eventId, eventType }) => {
    processedIds.add(eventId);
    return { eventId, eventType, async save() { return this; } };
  };
  EmailMessage.findOne = async ({ resendEmailId }) =>
    resendEmailId === "re_email_123" ? mockMessage : null;

  const wh = new Webhook(testSecret);
  const sendSigned = async (msgId, bodyObj) => {
    const raw = JSON.stringify(bodyObj);
    const ts = new Date();
    const sig = wh.sign(msgId, ts, raw);
    return processWebhookPayload({
      rawBody: Buffer.from(raw),
      headers: {
        "svix-id": msgId,
        "svix-timestamp": Math.floor(ts.getTime() / 1000).toString(),
        "svix-signature": sig,
      },
      parsedBody: bodyObj,
    });
  };

  try {
    // 1. email.delivery_delayed
    const delayedRes = await sendSigned("evt_delay_1", {
      type: "email.delivery_delayed",
      created_at: "2026-12-11T10:00:00.000Z",
      data: { email_id: "re_email_123", reason: "Temporary greylisting" },
    });
    assert.equal(delayedRes.status, "processed");
    assert.equal(mockMessage.status, "delivery_delayed");
    assert.equal(mockMessage.errorMessage, "Temporary greylisting");

    // 2. email.delivered
    const deliveredRes = await sendSigned("evt_deliv_1", {
      type: "email.delivered",
      created_at: "2026-12-11T10:05:00.000Z",
      data: { email_id: "re_email_123" },
    });
    assert.equal(deliveredRes.status, "processed");
    assert.equal(mockMessage.status, "delivered");
    assert.equal(mockMessage.deliveredAt.toISOString(), "2026-12-11T10:05:00.000Z");
    assert.equal(mockMessage.errorMessage, "");

    // 3. Duplicate webhook replay is ignored safely
    const dupRes = await sendSigned("evt_deliv_1", {
      type: "email.delivered",
      data: { email_id: "re_email_123" },
    });
    assert.equal(dupRes.status, "duplicate");

    // 4. email.failed
    const failedRes = await sendSigned("evt_fail_1", {
      type: "email.failed",
      created_at: "2026-12-11T10:06:00.000Z",
      data: { email_id: "re_email_123", failed: { reason: "Mailbox full" } },
    });
    assert.equal(failedRes.status, "processed");
    assert.equal(mockMessage.status, "failed");
    assert.equal(mockMessage.errorMessage, "Mailbox full");

    // 5. email.complained
    const complainedRes = await sendSigned("evt_comp_1", {
      type: "email.complained",
      data: { email_id: "re_email_123" },
    });
    assert.equal(complainedRes.status, "processed");
    assert.equal(mockMessage.status, "complained");
  } finally {
    config.RESEND_WEBHOOK_SECRET = originalSecret;
    EmailWebhookEvent.findOne = originalWebhookFindOne;
    EmailWebhookEvent.create = originalWebhookCreate;
    EmailMessage.findOne = originalMsgFindOne;
    if (originalReadyState) {
      Object.defineProperty(mongoose.connection, "readyState", originalReadyState);
    }
  }
});

test("handleInboundEmailEvent parses inbound payload, attachments, CC/BCC, and deduplicates", async () => {
  const originalReadyState = Object.getOwnPropertyDescriptor(mongoose.connection, "readyState");
  const originalApiKey = config.RESEND_API_KEY;
  const originalMsgFindOne = EmailMessage.findOne;
  const originalMsgCreate = EmailMessage.create;
  const originalConvFindOne = EmailConversation.findOne;
  const originalConvCreate = EmailConversation.create;

  Object.defineProperty(mongoose.connection, "readyState", { value: 1, configurable: true });
  config.RESEND_API_KEY = "";

  const storedMessages = [];
  EmailMessage.findOne = async (query) => {
    if (query?.resendEmailId) {
      return storedMessages.find((m) => m.resendEmailId === query.resendEmailId) || null;
    }
    return null;
  };
  EmailMessage.create = async (doc) => {
    storedMessages.push(doc);
    return doc;
  };
  EmailConversation.findOne = () => ({ sort: async () => null });
  EmailConversation.create = async (doc) => doc;

  try {
    const inboundPayload = {
      email_id: "recv_999",
      from: ["Client Name <client@example.com>"],
      to: ["contact@kraviona.com"],
      cc: ["team@kraviona.com"],
      subject: "Inbound Quote Request",
      html: "<p>Hello</p><script>evil()</script>",
      text: "Hello",
      created_at: "2026-12-11T11:00:00.000Z",
      attachments: [
        { id: "att_1", filename: "spec.pdf", content_type: "application/pdf", size: 2048 },
      ],
    };

    const first = await handleInboundEmailEvent(inboundPayload);
    assert.equal(first.direction, "inbound");
    assert.equal(first.sender.email, "client@example.com");
    assert.deepEqual(first.to, ["contact@kraviona.com"]);
    assert.deepEqual(first.cc, ["team@kraviona.com"]);
    assert.equal(first.attachments.length, 1);
    assert.equal(first.attachments[0].filename, "spec.pdf");
    assert.equal(first.bodyHtml.includes("<script>"), false);

    // Second call with same email_id returns existing without creating duplicate
    const second = await handleInboundEmailEvent(inboundPayload);
    assert.equal(second.resendEmailId, "recv_999");
    assert.equal(storedMessages.length, 1);
  } finally {
    config.RESEND_API_KEY = originalApiKey;
    EmailMessage.findOne = originalMsgFindOne;
    EmailMessage.create = originalMsgCreate;
    EmailConversation.findOne = originalConvFindOne;
    EmailConversation.create = originalConvCreate;
    if (originalReadyState) {
      Object.defineProperty(mongoose.connection, "readyState", originalReadyState);
    }
  }
});

test("dispatchAndRecordOutboundEmail persists failed email record in DB when Resend is unconfigured or errors", async () => {
  const originalReadyState = Object.getOwnPropertyDescriptor(mongoose.connection, "readyState");
  const originalApiKey = config.RESEND_API_KEY;
  const originalSave = EmailMessage.prototype.save;

  Object.defineProperty(mongoose.connection, "readyState", { value: 1, configurable: true });
  config.RESEND_API_KEY = "";

  const savedDocs = [];
  EmailMessage.prototype.save = async function () {
    savedDocs.push(this);
    return this;
  };

  try {
    await assert.rejects(
      dispatchAndRecordOutboundEmail({
        conversationId: "CNV-FAIL-TEST",
        to: ["client@example.com"],
        cc: ["cc@example.com"],
        bcc: ["bcc@example.com"],
        subject: "Failed Send Test",
        text: "Hello",
        throwOnFailure: true,
      }),
      /RESEND_API_KEY/i
    );

    assert.equal(savedDocs.length, 1);
    assert.equal(savedDocs[0].status, "failed");
    assert.equal(savedDocs[0].direction, "outbound");
    assert.deepEqual(savedDocs[0].cc, ["cc@example.com"]);
    assert.deepEqual(savedDocs[0].bcc, ["bcc@example.com"]);
    assert.ok(savedDocs[0].failedAt instanceof Date);
    assert.equal(savedDocs[0].deliveredAt, null);
  } finally {
    config.RESEND_API_KEY = originalApiKey;
    EmailMessage.prototype.save = originalSave;
    if (originalReadyState) {
      Object.defineProperty(mongoose.connection, "readyState", originalReadyState);
    }
  }
});

test("processWebhookPayload processes inbox.email.received events with Svix verification", async () => {
  const originalReadyState = Object.getOwnPropertyDescriptor(mongoose.connection, "readyState");
  const originalSecret = config.RESEND_WEBHOOK_SECRET;
  const originalApiKey = config.RESEND_API_KEY;
  const originalWebhookFindOne = EmailWebhookEvent.findOne;
  const originalWebhookCreate = EmailWebhookEvent.create;
  const originalMsgFindOne = EmailMessage.findOne;
  const originalMsgCreate = EmailMessage.create;
  const originalConvFindOne = EmailConversation.findOne;
  const originalConvCreate = EmailConversation.create;

  const testSecret = "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw";
  config.RESEND_WEBHOOK_SECRET = testSecret;
  config.RESEND_API_KEY = "";
  Object.defineProperty(mongoose.connection, "readyState", { value: 1, configurable: true });

  const storedMessages = [];
  EmailWebhookEvent.findOne = async () => null;
  EmailWebhookEvent.create = async (doc) => ({ ...doc, async save() { return this; } });
  EmailMessage.findOne = async () => null;
  EmailMessage.create = async (doc) => {
    const saved = { ...doc, async save() { return this; } };
    storedMessages.push(saved);
    return saved;
  };
  EmailConversation.findOne = () => ({ sort: async () => null });
  EmailConversation.create = async (doc) => ({ ...doc, async save() { return this; } });

  try {
    const wh = new Webhook(testSecret);
    const bodyObj = {
      type: "inbox.email.received",
      created_at: "2026-12-12T03:00:00.000Z",
      data: {
        email_id: "inbox_evt_001",
        from: ["Client <client@example.com>"],
        to: ["support@kraviona.com"],
        subject: "Inbox Webhook Test",
        text: "Hello from inbox event",
      },
    };
    const raw = JSON.stringify(bodyObj);
    const ts = new Date();
    const msgId = "msg_inbox_001";
    const sig = wh.sign(msgId, ts, raw);

    const res = await processWebhookPayload({
      rawBody: raw,
      headers: {
        "svix-id": msgId,
        "svix-timestamp": Math.floor(ts.getTime() / 1000).toString(),
        "svix-signature": sig,
      },
      parsedBody: bodyObj,
    });

    assert.equal(res.status, "processed");
    assert.equal(storedMessages.length, 1);
    assert.equal(storedMessages[0].direction, "inbound");
    assert.equal(storedMessages[0].resendEmailId, "inbox_evt_001");
  } finally {
    config.RESEND_WEBHOOK_SECRET = originalSecret;
    config.RESEND_API_KEY = originalApiKey;
    EmailWebhookEvent.findOne = originalWebhookFindOne;
    EmailWebhookEvent.create = originalWebhookCreate;
    EmailMessage.findOne = originalMsgFindOne;
    EmailMessage.create = originalMsgCreate;
    EmailConversation.findOne = originalConvFindOne;
    EmailConversation.create = originalConvCreate;
    if (originalReadyState) {
      Object.defineProperty(mongoose.connection, "readyState", originalReadyState);
    }
  }
});
