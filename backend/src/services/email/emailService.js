import { Webhook } from "svix";
import mongoose from "mongoose";
import config from "../../config/config.js";
import {
  EmailConversation,
  EmailMessage,
  EmailWebhookEvent,
} from "../../models/emails/index.js";
import { MessageModel } from "../../models/messages/message.model.js";
import {
  getResendClient,
  isResendReady,
  isWebhookSecretConfigured,
  getSenderIdentity,
  getSenderEmail,
  getSenderName,
  getAdminNotificationEmail,
  getInboundEmailDomain,
  parseEmailIdentity,
} from "./resendClient.js";
import {
  buildContactFormNotificationHtml,
  buildCustomerAcknowledgmentHtml,
  buildAdminReplyHtml,
  buildNewInquiryNotificationHtml,
  buildEmailFailureNotificationHtml,
  buildPasswordResetEmailHtml,
  escapeHtml,
} from "./emailTemplates.js";

const ALLOWED_EMAIL_TAGS = new Set([
  "a", "b", "blockquote", "br", "code", "del", "div", "em",
  "h1", "h2", "h3", "h4", "h5", "h6", "hr", "i", "img", "li", "ol", "p",
  "pre", "s", "span", "strike", "strong", "table", "tbody",
  "td", "th", "thead", "tr", "u", "ul",
]);

const ALLOWED_EMAIL_ATTRS = new Set([
  "href", "name", "target", "rel", "src", "alt", "title", "width", "height", "style", "class",
]);

const EMAIL_VALIDATION_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const callResendWithRetry = async (fn, { maxRetries = 3, baseDelayMs = 600 } = {}) => {
  let attempt = 0;
  while (true) {
    try {
      const res = await fn();
      const statusCode = res?.error?.statusCode || res?.statusCode;
      if (res?.error && statusCode === 429 && attempt < maxRetries) {
        attempt += 1;
        await sleep(baseDelayMs * attempt);
        continue;
      }
      return res;
    } catch (err) {
      const statusCode = err?.statusCode || err?.status;
      if (statusCode === 429 && attempt < maxRetries) {
        attempt += 1;
        await sleep(baseDelayMs * attempt);
        continue;
      }
      throw err;
    }
  }
};

export const sanitizeEmailHtml = (dirtyHtml) => {
  if (!dirtyHtml || typeof dirtyHtml !== "string") return "";

  let clean = dirtyHtml
    .replace(/<(script|style|iframe|object|embed|svg|form|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|style|iframe|object|embed|svg|form|meta|link|base|input|textarea|button|select)\b[^>]*\/?>/gi, "");

  clean = clean.replace(/<(\/?)([a-zA-Z0-9-]+)([^>]*)>/g, (_full, closingSlash, rawTag, rawAttrs) => {
    const tag = rawTag.toLowerCase();
    if (!ALLOWED_EMAIL_TAGS.has(tag)) return "";
    if (closingSlash) return `</${tag}>`;

    const safeAttrs = [];
    const attrRegex = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
    let match;
    let hasRel = false;
    let hasTarget = false;

    while ((match = attrRegex.exec(rawAttrs)) !== null) {
      const attrName = match[1].toLowerCase();
      if (attrName.startsWith("on") || !ALLOWED_EMAIL_ATTRS.has(attrName)) continue;

      let val = match[2] ?? match[3] ?? match[4] ?? "";
      if ((attrName === "href" || attrName === "src") && /^\s*(javascript|vbscript|data:text\/html)/i.test(val)) {
        continue;
      }

      if (attrName === "style") {
        if (/expression\s*\(|javascript:|vbscript:|-moz-binding|behavior\s*:/i.test(val)) {
          continue;
        }
      }

      if (tag === "a" && attrName === "rel") {
        hasRel = true;
        val = "noopener noreferrer";
      }
      if (tag === "a" && attrName === "target") {
        hasTarget = true;
        val = "_blank";
      }

      const escapedVal = val.replace(/"/g, "&quot;");
      safeAttrs.push(`${attrName}="${escapedVal}"`);
    }

    if (tag === "a") {
      if (!hasTarget) safeAttrs.push('target="_blank"');
      if (!hasRel) safeAttrs.push('rel="noopener noreferrer"');
    }

    const selfClosing = tag === "br" || tag === "hr" || tag === "img" ? " /" : "";
    return `<${tag}${safeAttrs.length ? ` ${safeAttrs.join(" ")}` : ""}${selfClosing}>`;
  });

  return clean;
};

export const stripHtmlToText = (html = "") => {
  if (!html || typeof html !== "string") return "";
  return html
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;/gi, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/[ \t]*\n[ \t]*/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
};

export const normalizeAddressList = (input) => {
  if (!input) return [];
  const items = Array.isArray(input)
    ? input
    : String(input).split(/[;,]/);

  const seen = new Set();
  const normalized = [];

  for (const item of items) {
    const candidate =
      typeof item === "object" && item !== null
        ? item.email || item.address || ""
        : String(item || "");
    const parsed = parseEmailIdentity(candidate);
    if (parsed.email && EMAIL_VALIDATION_REGEX.test(parsed.email) && !seen.has(parsed.email)) {
      seen.add(parsed.email);
      normalized.push(parsed.email);
    }
  }

  return normalized;
};

const truncateSubject = (subject = "(No Subject)", maxLen = 200) => {
  const clean = String(subject || "(No Subject)").trim() || "(No Subject)";
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 3)}...` : clean;
};

export const generateUniqueId = (prefix = "MSG") => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randomStr = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `${prefix}-${dateStr}-${randomStr}`;
};

const isDbConnected = () => mongoose.connection.readyState === 1;

/**
 * Shared outbound dispatcher: sends email via Resend SDK and ALWAYS persists
 * the EmailMessage record in MongoDB (including failed sends and Resend errors).
 * Never marks an email as "delivered" merely because Resend accepted it;
 * accepted emails are recorded as "sent" until a delivery webhook arrives.
 */
export const dispatchAndRecordOutboundEmail = async ({
  conversationId,
  messageId = generateUniqueId("OUT"),
  to,
  cc = [],
  bcc = [],
  recipientName = "",
  subject,
  html,
  text,
  replyTo,
  headers,
  source = "admin_composer",
  adminUser = null,
  inReplyTo = "",
  existingMessage = null,
  throwOnFailure = true,
}) => {
  const toList = normalizeAddressList(to);
  const ccList = normalizeAddressList(cc);
  const bccList = normalizeAddressList(bcc);

  if (toList.length === 0) {
    const err = new Error("At least one valid recipient email address is required");
    err.status = 400;
    throw err;
  }

  const cleanSubject = String(subject || "(No Subject)").trim() || "(No Subject)";
  const cleanText = String(text || "").trim() || stripHtmlToText(html || "");
  const rawHtml = html || `<p>${escapeHtml(cleanText).replace(/\n/g, "<br>")}</p>`;
  const safeHtml = sanitizeEmailHtml(rawHtml);
  const primaryRecipient = toList[0];
  const cleanRecipientName = String(recipientName || "").trim() || primaryRecipient.split("@")[0];
  const senderEmail = getSenderEmail();
  const senderName = adminUser?.name || getSenderName();
  const effectiveReplyTo = replyTo ? parseEmailIdentity(replyTo).email : senderEmail;

  let msgDoc = existingMessage;
  if (!msgDoc) {
    msgDoc = new EmailMessage({
      messageId,
      conversationId,
      direction: "outbound",
      sender: {
        name: senderName,
        email: senderEmail,
      },
      recipient: {
        name: cleanRecipientName,
        email: primaryRecipient,
      },
      to: toList,
      cc: ccList,
      bcc: bccList,
      replyTo: effectiveReplyTo,
      subject: cleanSubject,
      bodyText: cleanText,
      bodyHtml: safeHtml,
      status: "queued",
      inReplyTo,
      source,
      headers: headers || {},
      sentBy: adminUser?._id || adminUser?.id || null,
    });
  } else {
    msgDoc.sender = { name: senderName, email: senderEmail };
    msgDoc.recipient = { name: cleanRecipientName, email: primaryRecipient };
    msgDoc.to = toList;
    msgDoc.cc = ccList;
    msgDoc.bcc = bccList;
    msgDoc.replyTo = effectiveReplyTo;
    msgDoc.subject = cleanSubject;
    msgDoc.bodyText = cleanText;
    msgDoc.bodyHtml = safeHtml;
    msgDoc.source = source || msgDoc.source;
    if (adminUser?._id || adminUser?.id) {
      msgDoc.sentBy = adminUser._id || adminUser.id;
    }
  }

  if (!isResendReady()) {
    const errMsg = "Resend is not configured on the server. Please set RESEND_API_KEY.";
    msgDoc.status = "failed";
    msgDoc.failedAt = new Date();
    msgDoc.errorMessage = errMsg;
    msgDoc.deliveryEvents.push({
      event: "failed",
      timestamp: new Date(),
      data: { reason: "RESEND_NOT_CONFIGURED" },
    });
    if (isDbConnected()) {
      await msgDoc.save();
    }
    if (throwOnFailure) {
      const err = new Error(errMsg);
      err.status = 503;
      err.emailMessage = msgDoc;
      throw err;
    }
    return { emailMessage: msgDoc, sendResult: { error: { message: errMsg } } };
  }

  const resend = getResendClient();
  const payload = {
    from: getSenderIdentity(),
    to: toList,
    replyTo: effectiveReplyTo,
    subject: cleanSubject,
    html: rawHtml,
    text: cleanText,
  };
  if (ccList.length > 0) payload.cc = ccList;
  if (bccList.length > 0) payload.bcc = bccList;
  if (headers && Object.keys(headers).length > 0) payload.headers = headers;

  let sendResult = null;
  try {
    sendResult = await resend.emails.send(payload);
  } catch (sdkErr) {
    const errMsg = sdkErr?.message || "Unexpected Resend SDK error";
    msgDoc.status = "failed";
    msgDoc.failedAt = new Date();
    msgDoc.errorMessage = errMsg;
    msgDoc.deliveryEvents.push({
      event: "failed",
      timestamp: new Date(),
      data: { error: errMsg },
    });
    if (isDbConnected()) {
      await msgDoc.save();
    }
    if (throwOnFailure) {
      const err = new Error(errMsg);
      err.status = sdkErr?.statusCode || 502;
      err.emailMessage = msgDoc;
      throw err;
    }
    return { emailMessage: msgDoc, sendResult: { error: { message: errMsg } } };
  }

  if (sendResult?.error) {
    const errMsg = sendResult.error.message || "Failed to send email via Resend";
    msgDoc.status = "failed";
    msgDoc.failedAt = new Date();
    msgDoc.errorMessage = errMsg;
    msgDoc.deliveryEvents.push({
      event: "failed",
      timestamp: new Date(),
      data: sendResult.error,
    });
    if (isDbConnected()) {
      await msgDoc.save();
    }
    if (throwOnFailure) {
      const err = new Error(errMsg);
      err.status = sendResult.error.statusCode || 400;
      err.emailMessage = msgDoc;
      throw err;
    }
    return { emailMessage: msgDoc, sendResult };
  }

  const resendId = sendResult?.data?.id || null;
  msgDoc.resendEmailId = resendId;
  msgDoc.status = "sent";
  msgDoc.sentAt = new Date();
  msgDoc.errorMessage = "";
  msgDoc.deliveryEvents.push({
    event: "sent",
    timestamp: new Date(),
    data: { id: resendId, acceptedByApi: true },
  });

  if (isDbConnected()) {
    await msgDoc.save();
  }

  return { emailMessage: msgDoc, sendResult };
};

/**
 * Handle new public contact form submission:
 * 1. Save conversation & inbound inquiry to DB
 * 2. Send notification email to admin via Resend & store outbound EmailMessage
 * 3. Send acknowledgment email to customer via Resend & store outbound EmailMessage
 */
export const handleContactFormSubmission = async ({
  firstName,
  lastName = "",
  email,
  phone = "",
  subject,
  message,
  source = "Website Contact Form",
}) => {
  const cleanFirst = String(firstName || "").trim();
  const cleanLast = String(lastName || "").trim();
  const cleanEmail = String(email || "").trim().toLowerCase();
  const cleanPhone = String(phone || "").trim();
  const cleanSubject = String(subject || "").trim() || "Service Inquiry";
  const cleanMessage = String(message || "").trim();
  const fullName = [cleanFirst, cleanLast].filter(Boolean).join(" ");

  const messageId = generateUniqueId("MSG");
  const conversationId = generateUniqueId("CNV");
  const adminInboxEmail = getAdminNotificationEmail();

  const conversation = await EmailConversation.create({
    conversationId,
    subject: truncateSubject(cleanSubject),
    customer: {
      name: fullName,
      email: cleanEmail,
      phone: cleanPhone,
    },
    status: "unread",
    source: "contact_form",
    unreadCount: 1,
    messageCount: 1,
    latestMessageSnippet: cleanMessage.slice(0, 250),
    tags: ["contact-form"],
    lastMessageAt: new Date(),
  });

  await EmailMessage.create({
    messageId,
    conversationId,
    direction: "inbound",
    sender: {
      name: fullName,
      email: cleanEmail,
    },
    recipient: {
      name: "Kraviona Support",
      email: adminInboxEmail,
    },
    to: [adminInboxEmail],
    replyTo: cleanEmail,
    subject: cleanSubject,
    bodyText: cleanMessage,
    bodyHtml: `<p>${escapeHtml(cleanMessage).replace(/\n/g, "<br>")}</p>`,
    status: "received",
    receivedAt: new Date(),
    source: "contact_form",
  });

  let legacyMessage = null;
  try {
    legacyMessage = await MessageModel.create({
      messageId,
      firstName: cleanFirst,
      lastName: cleanLast,
      email: cleanEmail,
      phone: cleanPhone,
      subject: cleanSubject,
      message: cleanMessage,
      status: "unread",
      source,
      conversationId,
      notificationStatus: "pending",
    });

    conversation.contactMessageId = legacyMessage._id;
    await conversation.save();
  } catch (err) {
    console.error("Warning: could not save to legacy MessageModel:", err.message);
  }

  let resendNotificationId = null;
  let notificationStatus = "skipped";
  let notificationError = null;

  const adminHtml = buildContactFormNotificationHtml({
    messageId,
    name: fullName,
    email: cleanEmail,
    phone: cleanPhone,
    subject: cleanSubject,
    message: cleanMessage,
    source,
  });

  const adminNotifyRes = await dispatchAndRecordOutboundEmail({
    conversationId,
    messageId: generateUniqueId("NTF"),
    to: [adminInboxEmail],
    recipientName: "Kraviona Admin",
    subject: `[New Inquiry] ${cleanSubject} - ${fullName}`,
    html: adminHtml,
    text: `New contact submission from ${fullName} (${cleanEmail}, Phone: ${cleanPhone || "N/A"}):\n\nSubject: ${cleanSubject}\n\nMessage:\n${cleanMessage}\n\nMessage ID: ${messageId}`,
    replyTo: cleanEmail,
    source: "contact_notification",
    throwOnFailure: false,
  });

  if (adminNotifyRes.emailMessage.status === "sent") {
    resendNotificationId = adminNotifyRes.emailMessage.resendEmailId;
    notificationStatus = "sent";
  } else {
    notificationStatus = isResendReady() ? "failed" : "skipped";
    notificationError = adminNotifyRes.emailMessage.errorMessage || null;
  }

  if (legacyMessage) {
    legacyMessage.resendEmailId = resendNotificationId;
    legacyMessage.notificationStatus = notificationStatus;
    await legacyMessage.save();
  }

  const ackHtml = buildCustomerAcknowledgmentHtml({
    name: fullName,
    messageId,
    subject: cleanSubject,
    message: cleanMessage,
  });

  await dispatchAndRecordOutboundEmail({
    conversationId,
    messageId: generateUniqueId("ACK"),
    to: [cleanEmail],
    recipientName: fullName,
    subject: `We've received your inquiry: ${cleanSubject} [${messageId}]`,
    html: ackHtml,
    text: `Hello ${fullName},\n\nThank you for reaching out to Kraviona Tech Solutions. We have received your inquiry (Ref: ${messageId}) and our team will get back to you within 1 business day.\n\nSummary of your message:\n${cleanMessage}\n\nBest regards,\nKraviona Team`,
    source: "customer_ack",
    throwOnFailure: false,
  });

  return {
    success: true,
    messageId,
    conversationId,
    resendNotificationId,
    notificationStatus,
    notificationError,
    data: {
      firstName: cleanFirst,
      lastName: cleanLast,
      email: cleanEmail,
      subject: cleanSubject,
    },
  };
};

/**
 * Handle new lead form submission:
 * Creates an inquiry conversation, inbound EmailMessage, and tracked outbound notification.
 */
export const handleLeadNotification = async (lead) => {
  const inquiryId = generateUniqueId("LEAD");
  const conversationId = generateUniqueId("CNV");
  const adminInboxEmail = getAdminNotificationEmail();
  const leadSubject = lead.subject || `Lead: ${lead.service || "New Inquiry"}`;

  try {
    await EmailConversation.create({
      conversationId,
      subject: truncateSubject(leadSubject),
      customer: {
        name: lead.name,
        email: lead.email,
        phone: lead.phone || "",
        company: lead.company || "",
      },
      status: "unread",
      source: "service_lead",
      unreadCount: 1,
      messageCount: 1,
      latestMessageSnippet: (lead.message || "").slice(0, 250),
      tags: ["lead-popup", lead.service].filter(Boolean),
      leadId: lead._id,
      lastMessageAt: new Date(),
    });

    await EmailMessage.create({
      messageId: inquiryId,
      conversationId,
      direction: "inbound",
      sender: {
        name: lead.name,
        email: lead.email,
      },
      recipient: {
        name: "Kraviona Support",
        email: adminInboxEmail,
      },
      to: [adminInboxEmail],
      replyTo: lead.email,
      subject: lead.subject || `Lead Inquiry: ${lead.service}`,
      bodyText: lead.message,
      bodyHtml: `<p>${escapeHtml(lead.message || "").replace(/\n/g, "<br>")}</p>`,
      status: "received",
      receivedAt: new Date(),
      source: "service_lead",
    });

    const leadHtml = buildNewInquiryNotificationHtml({
      inquiryId,
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      service: lead.service,
      budget: lead.budget,
      company: lead.company,
      message: lead.message,
      sourceUrl: lead.page,
    });

    await dispatchAndRecordOutboundEmail({
      conversationId,
      messageId: generateUniqueId("LNTF"),
      to: [adminInboxEmail],
      recipientName: "Kraviona Admin",
      subject: `[High Intent Lead] ${lead.service || "Service Lead"} - ${lead.name}`,
      html: leadHtml,
      text: `New Lead received from ${lead.name} (${lead.email}, Phone: ${lead.phone || "N/A"}):\n\nService: ${lead.service}\nBudget: ${lead.budget}\nCompany: ${lead.company || "N/A"}\n\nMessage:\n${lead.message}\n\nRef: ${inquiryId}`,
      replyTo: lead.email,
      source: "lead_notification",
      throwOnFailure: false,
    });
  } catch (err) {
    console.error("Error processing lead email notification:", err);
  }
};

/**
 * Super Admin sends a reply to an existing customer conversation
 */
export const sendAdminReply = async ({
  conversationId,
  replyText,
  replyHtml,
  cc = [],
  bcc = [],
  adminUser,
}) => {
  const conversation = await EmailConversation.findOne({ conversationId });
  if (!conversation) {
    const err = new Error("Conversation not found");
    err.status = 404;
    throw err;
  }

  const latestInbound = await EmailMessage.findOne({
    conversationId,
    direction: "inbound",
  }).sort({ createdAt: -1 });

  const cleanReplyText = String(replyText || "").trim() || stripHtmlToText(replyHtml || "");
  const subject = conversation.subject.startsWith("Re:")
    ? conversation.subject
    : `Re: ${conversation.subject} [${conversation.conversationId}]`;

  const sanitizedReplyBody = sanitizeEmailHtml(
    replyHtml || `<p>${escapeHtml(cleanReplyText).replace(/\n/g, "<br>")}</p>`
  );

  const finalHtml = buildAdminReplyHtml({
    customerName: conversation.customer.name,
    replyBody: sanitizedReplyBody,
    originalSubject: conversation.subject,
    originalMessage: latestInbound?.bodyText || "",
    adminName: adminUser?.name || "Kraviona Support",
  });

  const finalPlainText = `${cleanReplyText}\n\n---\nOn ${
    latestInbound?.createdAt ? new Date(latestInbound.createdAt).toLocaleString() : "earlier"
  }, ${conversation.customer.name} wrote:\n${latestInbound?.bodyText || ""}`;

  const refHeader = latestInbound?.internetMessageId || (latestInbound?.messageId ? `<${latestInbound.messageId}@${getInboundEmailDomain()}>` : "");

  const { emailMessage } = await dispatchAndRecordOutboundEmail({
    conversationId,
    messageId: generateUniqueId("REPLY"),
    to: [conversation.customer.email],
    cc,
    bcc,
    recipientName: conversation.customer.name,
    subject,
    html: finalHtml,
    text: finalPlainText,
    headers: refHeader
      ? {
          "In-Reply-To": refHeader,
          References: refHeader,
        }
      : undefined,
    source: "admin_reply",
    adminUser,
    inReplyTo: latestInbound?.messageId || "",
    throwOnFailure: true,
  });

  conversation.status = "replied";
  conversation.messageCount = (conversation.messageCount || 0) + 1;
  conversation.lastMessageAt = new Date();
  conversation.latestMessageSnippet = `Reply sent: ${cleanReplyText.slice(0, 200)}`;
  await conversation.save();

  if (conversation.contactMessageId) {
    await MessageModel.findByIdAndUpdate(conversation.contactMessageId, {
      status: "replied",
    });
  }

  return emailMessage;
};

/**
 * Save or update an email draft without sending it
 */
export const saveEmailDraft = async ({
  draftId = null,
  to = "",
  cc = [],
  bcc = [],
  recipientName = "",
  subject = "",
  bodyText = "",
  bodyHtml = "",
  adminUser = null,
}) => {
  const toList = normalizeAddressList(to);
  const ccList = normalizeAddressList(cc);
  const bccList = normalizeAddressList(bcc);
  const cleanSubject = String(subject || "").trim() || "(Untitled Draft)";
  const cleanText = String(bodyText || "").trim();
  const safeHtml = sanitizeEmailHtml(
    bodyHtml || (cleanText ? `<p>${escapeHtml(cleanText).replace(/\n/g, "<br>")}</p>` : "")
  );
  const primaryRecipient = toList[0] || "";
  const cleanName = String(recipientName || "").trim() || (primaryRecipient ? primaryRecipient.split("@")[0] : "Draft Recipient");

  if (draftId) {
    const existingDraft = await EmailMessage.findById(draftId);
    if (!existingDraft) {
      const err = new Error("Draft not found");
      err.status = 404;
      throw err;
    }
    if (existingDraft.status !== "draft") {
      const err = new Error("Only draft messages can be edited as drafts");
      err.status = 400;
      throw err;
    }

    existingDraft.recipient = { name: cleanName, email: primaryRecipient };
    existingDraft.to = toList;
    existingDraft.cc = ccList;
    existingDraft.bcc = bccList;
    existingDraft.subject = cleanSubject;
    existingDraft.bodyText = cleanText;
    existingDraft.bodyHtml = safeHtml;
    existingDraft.sentBy = adminUser?._id || adminUser?.id || existingDraft.sentBy;
    await existingDraft.save();

    await EmailConversation.findOneAndUpdate(
      { conversationId: existingDraft.conversationId },
      {
        $set: {
          subject: truncateSubject(cleanSubject),
          "customer.name": cleanName,
          "customer.email": primaryRecipient,
          latestMessageSnippet: cleanText.slice(0, 250),
          lastMessageAt: new Date(),
        },
      }
    );

    return existingDraft;
  }

  const conversationId = generateUniqueId("CNV");
  const messageId = generateUniqueId("DRF");

  const conversation = await EmailConversation.create({
    conversationId,
    subject: truncateSubject(cleanSubject),
    customer: {
      name: cleanName,
      email: primaryRecipient,
    },
    status: "draft",
    source: "admin_outbound",
    unreadCount: 0,
    messageCount: 1,
    latestMessageSnippet: cleanText.slice(0, 250),
    tags: ["draft"],
    lastMessageAt: new Date(),
  });

  const draftMessage = await EmailMessage.create({
    messageId,
    conversationId: conversation.conversationId,
    direction: "outbound",
    sender: {
      name: adminUser?.name || getSenderName(),
      email: getSenderEmail(),
    },
    recipient: {
      name: cleanName,
      email: primaryRecipient,
    },
    to: toList,
    cc: ccList,
    bcc: bccList,
    replyTo: getSenderEmail(),
    subject: cleanSubject,
    bodyText: cleanText,
    bodyHtml: safeHtml,
    status: "draft",
    source: "admin_draft",
    sentBy: adminUser?._id || adminUser?.id || null,
  });

  return draftMessage;
};

/**
 * Super Admin composes a brand new outbound email (or sends an existing draft)
 */
export const sendAdminComposedEmail = async ({
  draftId = null,
  to,
  cc = [],
  bcc = [],
  recipientName = "",
  subject,
  bodyText,
  bodyHtml,
  adminUser,
}) => {
  const toList = normalizeAddressList(to);
  if (toList.length === 0) {
    const err = new Error("Valid recipient email is required");
    err.status = 400;
    throw err;
  }
  if (!subject || !String(subject).trim()) {
    const err = new Error("Subject is required");
    err.status = 400;
    throw err;
  }
  if (!bodyText && !bodyHtml) {
    const err = new Error("Email body is required");
    err.status = 400;
    throw err;
  }

  const cleanTo = toList[0];
  const cleanSubject = String(subject).trim();
  const cleanText = String(bodyText || "").trim() || stripHtmlToText(bodyHtml || "");
  const rawHtml = bodyHtml || `<p>${escapeHtml(cleanText).replace(/\n/g, "<br>")}</p>`;
  const cleanName = String(recipientName || "").trim() || cleanTo.split("@")[0];

  let existingDraft = null;
  let conversation = null;

  if (draftId) {
    existingDraft = await EmailMessage.findById(draftId);
    if (!existingDraft) {
      const err = new Error("Draft not found");
      err.status = 404;
      throw err;
    }
    conversation = await EmailConversation.findOne({ conversationId: existingDraft.conversationId });
  }

  if (!conversation) {
    const conversationId = generateUniqueId("CNV");
    conversation = await EmailConversation.create({
      conversationId,
      subject: truncateSubject(cleanSubject),
      customer: {
        name: cleanName,
        email: cleanTo,
      },
      status: "replied",
      source: "admin_outbound",
      unreadCount: 0,
      messageCount: 1,
      latestMessageSnippet: cleanText.slice(0, 250),
      tags: ["outbound"],
      lastMessageAt: new Date(),
    });
  } else {
    conversation.subject = truncateSubject(cleanSubject);
    conversation.customer = {
      ...(conversation.customer?.toObject?.() || conversation.customer || {}),
      name: cleanName,
      email: cleanTo,
    };
    conversation.status = "replied";
    conversation.latestMessageSnippet = cleanText.slice(0, 250);
    conversation.lastMessageAt = new Date();
    await conversation.save();
  }

  const { emailMessage } = await dispatchAndRecordOutboundEmail({
    conversationId: conversation.conversationId,
    messageId: existingDraft?.messageId || generateUniqueId("OUT"),
    to: toList,
    cc,
    bcc,
    recipientName: cleanName,
    subject: cleanSubject,
    html: rawHtml,
    text: cleanText,
    source: "admin_composer",
    adminUser,
    existingMessage: existingDraft,
    throwOnFailure: true,
  });

  return { conversation, emailMessage };
};

/**
 * Super Admin sends a test email and records it in the database
 */
export const sendTestVerificationEmail = async ({ to, adminUser }) => {
  const targetEmail = parseEmailIdentity(to || adminUser?.email || getAdminNotificationEmail()).email;
  const conversationId = generateUniqueId("CNV");
  const subject = "Kraviona Email System — Test Verification";
  const text = `Kraviona Email System is operational. Sent from ${getSenderIdentity()} to ${targetEmail} at ${new Date().toISOString()}`;
  const html = `
    <div style="font-family: sans-serif; padding: 20px; color: #1e293b;">
      <h2 style="color: #123f46;">Kraviona Email System is Working!</h2>
      <p>This test email confirms that your Resend integration is operational.</p>
      <ul>
        <li><strong>Sender Identity:</strong> ${escapeHtml(getSenderIdentity())}</li>
        <li><strong>Recipient:</strong> ${escapeHtml(targetEmail)}</li>
        <li><strong>Timestamp:</strong> ${new Date().toISOString()}</li>
      </ul>
    </div>
  `;

  await EmailConversation.create({
    conversationId,
    subject: truncateSubject(subject),
    customer: {
      name: targetEmail.split("@")[0],
      email: targetEmail,
    },
    status: "replied",
    source: "admin_outbound",
    unreadCount: 0,
    messageCount: 1,
    latestMessageSnippet: text.slice(0, 250),
    tags: ["test-send"],
    lastMessageAt: new Date(),
  });

  const { emailMessage, sendResult } = await dispatchAndRecordOutboundEmail({
    conversationId,
    messageId: generateUniqueId("TST"),
    to: [targetEmail],
    recipientName: targetEmail.split("@")[0],
    subject,
    html,
    text,
    source: "test_send",
    adminUser,
    throwOnFailure: true,
  });

  return { emailMessage, resendData: sendResult?.data };
};

/**
 * Super Admin retries sending a failed / bounced / delayed / draft email
 */
export const retryEmailSend = async (emailMessageId, adminUser) => {
  const emailMsg = await EmailMessage.findById(emailMessageId);
  if (!emailMsg) {
    const err = new Error("Email message not found");
    err.status = 404;
    throw err;
  }

  if (emailMsg.direction !== "outbound") {
    const err = new Error("Only outbound emails can be sent or retried");
    err.status = 400;
    throw err;
  }

  const recipients =
    Array.isArray(emailMsg.to) && emailMsg.to.length > 0
      ? emailMsg.to
      : emailMsg.recipient?.email
      ? [emailMsg.recipient.email]
      : [];

  emailMsg.retryCount = (emailMsg.retryCount || 0) + 1;
  emailMsg.resendEmailId = null;

  const { emailMessage } = await dispatchAndRecordOutboundEmail({
    conversationId: emailMsg.conversationId,
    messageId: emailMsg.messageId,
    to: recipients,
    cc: emailMsg.cc || [],
    bcc: emailMsg.bcc || [],
    recipientName: emailMsg.recipient?.name || "",
    subject: emailMsg.subject,
    html: emailMsg.bodyHtml || `<p>${escapeHtml(emailMsg.bodyText || "").replace(/\n/g, "<br>")}</p>`,
    text: emailMsg.bodyText,
    replyTo: emailMsg.replyTo || getSenderEmail(),
    source: emailMsg.source || "admin_composer",
    adminUser,
    existingMessage: emailMsg,
    throwOnFailure: true,
  });

  return emailMessage;
};

/**
 * Normalize headers for Svix signature verification across mixed-case / standardwebhooks headers
 */
const normalizeSvixHeaders = (headers = {}) => {
  const lowered = {};
  for (const [k, v] of Object.entries(headers || {})) {
    lowered[k.toLowerCase()] = v;
  }
  return {
    "svix-id": lowered["svix-id"] || lowered["webhook-id"],
    "svix-timestamp": lowered["svix-timestamp"] || lowered["webhook-timestamp"],
    "svix-signature": lowered["svix-signature"] || lowered["webhook-signature"],
  };
};

/**
 * Process Resend Webhook with signature verification and idempotency
 */
export const processWebhookPayload = async ({ rawBody, headers, parsedBody }) => {
  const webhookSecret = String(config.RESEND_WEBHOOK_SECRET || "").trim();

  if (!isWebhookSecretConfigured()) {
    const error = new Error("RESEND_WEBHOOK_SECRET is not configured on the server");
    error.status = 401;
    throw error;
  }

  const normalizedHeaders = normalizeSvixHeaders(headers);
  try {
    const wh = new Webhook(webhookSecret);
    wh.verify(rawBody, normalizedHeaders);
  } catch (err) {
    console.error("Resend Webhook signature verification failed:", err.message);
    const error = new Error(`Invalid webhook signature: ${err.message}`);
    error.status = 401;
    throw error;
  }

  const payload = parsedBody || {};
  const eventType = payload.type || headers["resend-event-type"] || "unknown";
  const eventId =
    normalizedHeaders["svix-id"] ||
    payload.id ||
    `evt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  let webhookEvent = null;
  if (isDbConnected()) {
    const existingEvent = await EmailWebhookEvent.findOne({ eventId });
    if (existingEvent) {
      return {
        status: "duplicate",
        message: "Event already processed",
        eventId,
      };
    }

    try {
      webhookEvent = await EmailWebhookEvent.create({
        eventId,
        eventType,
        status: "processed",
        payload,
        processedAt: new Date(),
      });
    } catch (dupErr) {
      if (dupErr?.code === 11000) {
        return {
          status: "duplicate",
          message: "Event already processed",
          eventId,
        };
      }
      throw dupErr;
    }
  }

  const eventData = payload.data || {};
  const resendEmailId = eventData.email_id || eventData.id;
  const eventTime = payload.created_at ? new Date(payload.created_at) : new Date();

  try {
    switch (eventType) {
      case "email.received":
      case "inbox.email.received": {
        await handleInboundEmailEvent(eventData);
        break;
      }

      case "email.sent": {
        if (resendEmailId && isDbConnected()) {
          const msg = await EmailMessage.findOne({ resendEmailId, direction: "outbound" });
          if (msg) {
            if (msg.status === "queued" || msg.status === "draft") {
              msg.status = "sent";
            }
            if (!msg.sentAt) msg.sentAt = eventTime;
            msg.deliveryEvents.push({
              event: "sent",
              timestamp: eventTime,
              data: eventData,
            });
            await msg.save();
          }
        }
        break;
      }

      case "email.delivered": {
        if (resendEmailId && isDbConnected()) {
          const msg = await EmailMessage.findOne({ resendEmailId, direction: "outbound" });
          if (msg) {
            msg.status = "delivered";
            msg.deliveredAt = eventTime;
            msg.errorMessage = "";
            msg.deliveryEvents.push({
              event: "delivered",
              timestamp: eventTime,
              data: eventData,
            });
            await msg.save();
          }
        }
        break;
      }

      case "email.delivery_delayed": {
        if (resendEmailId && isDbConnected()) {
          const msg = await EmailMessage.findOne({ resendEmailId, direction: "outbound" });
          if (msg) {
            if (msg.status !== "delivered" && msg.status !== "bounced" && msg.status !== "complained") {
              msg.status = "delivery_delayed";
            }
            msg.errorMessage =
              eventData.reason ||
              eventData.message ||
              "Delivery delayed by destination server; Resend will retry automatically";
            msg.deliveryEvents.push({
              event: "delivery_delayed",
              timestamp: eventTime,
              data: eventData,
            });
            await msg.save();
          }
        }
        break;
      }

      case "email.bounced": {
        if (resendEmailId && isDbConnected()) {
          const msg = await EmailMessage.findOne({ resendEmailId, direction: "outbound" });
          if (msg) {
            msg.status = "bounced";
            msg.failedAt = eventTime;
            msg.errorMessage =
              eventData.bounce?.message ||
              eventData.reason ||
              "Email bounced by destination server";
            msg.deliveryEvents.push({
              event: "bounced",
              timestamp: eventTime,
              data: eventData,
            });
            await msg.save();

            const adminInbox = getAdminNotificationEmail();
            if (
              msg.source !== "failure_alert" &&
              msg.recipient?.email !== adminInbox
            ) {
              const alertHtml = buildEmailFailureNotificationHtml({
                messageId: msg.messageId,
                recipient: msg.recipient?.email || "",
                subject: msg.subject,
                errorMessage: msg.errorMessage,
                failedAt: eventTime,
              });
              await dispatchAndRecordOutboundEmail({
                conversationId: msg.conversationId,
                messageId: generateUniqueId("ALRT"),
                to: [adminInbox],
                recipientName: "Kraviona Admin",
                subject: `[Alert] Email delivery bounced: ${msg.subject}`,
                html: alertHtml,
                text: `Delivery bounced for ${msg.recipient?.email}: ${msg.errorMessage}`,
                source: "failure_alert",
                throwOnFailure: false,
              }).catch((alertErr) =>
                console.error("Could not send bounce alert to admin:", alertErr.message)
              );
            }
          }
        }
        break;
      }

      case "email.complained": {
        if (resendEmailId && isDbConnected()) {
          const msg = await EmailMessage.findOne({ resendEmailId, direction: "outbound" });
          if (msg) {
            msg.status = "complained";
            msg.errorMessage =
              eventData.reason || "Recipient marked the email as spam (complaint)";
            msg.deliveryEvents.push({
              event: "complained",
              timestamp: eventTime,
              data: eventData,
            });
            await msg.save();
          }
        }
        break;
      }

      case "email.failed": {
        if (resendEmailId && isDbConnected()) {
          const msg = await EmailMessage.findOne({ resendEmailId, direction: "outbound" });
          if (msg) {
            msg.status = "failed";
            msg.failedAt = eventTime;
            msg.errorMessage =
              eventData.failed?.reason ||
              eventData.error?.message ||
              eventData.reason ||
              "Email delivery failed";
            msg.deliveryEvents.push({
              event: "failed",
              timestamp: eventTime,
              data: eventData,
            });
            await msg.save();
          }
        }
        break;
      }

      case "email.opened":
      case "email.clicked": {
        if (resendEmailId && isDbConnected()) {
          const msg = await EmailMessage.findOne({ resendEmailId, direction: "outbound" });
          if (msg) {
            msg.deliveryEvents.push({
              event: eventType.replace("email.", ""),
              timestamp: eventTime,
              data: eventData,
            });
            await msg.save();
          }
        }
        break;
      }

      default:

        break;
    }
  } catch (procErr) {
    if (webhookEvent) {
      webhookEvent.status = "failed";
      webhookEvent.error = procErr.message;
      await webhookEvent.save();
    }
    throw procErr;
  }

  return {
    status: "processed",
    eventId,
    eventType,
  };
};

/**
 * Handle genuine inbound email received event from Resend
 */
export async function handleInboundEmailEvent(data = {}) {
  if (!isDbConnected()) {
    return null;
  }

  const receivingEmailId = data.email_id || data.id || null;
  let existingEmptyInbound = null;
  if (receivingEmailId) {
    const existingInbound = await EmailMessage.findOne({
      resendEmailId: receivingEmailId,
      direction: "inbound",
    });
    if (existingInbound) {
      const hasBody = Boolean(
        String(existingInbound.bodyText || "").trim() ||
          String(existingInbound.bodyHtml || "").trim()
      );
      if (hasBody) {
        return existingInbound;
      }
      existingEmptyInbound = existingInbound;
    }
  }

  let fullEmail = data;
  let attachmentList = Array.isArray(data.attachments) ? data.attachments : [];

  if (isResendReady() && receivingEmailId) {
    const resend = getResendClient();
    try {
      if (resend.emails?.receiving?.get) {
        const fullContent = await callResendWithRetry(() =>
          resend.emails.receiving.get(receivingEmailId)
        );
        if (fullContent?.error) {
          console.warn(
            `Resend Receiving API returned error for ${receivingEmailId}:`,
            fullContent.error.message || fullContent.error
          );
        } else if (fullContent?.data) {
          fullEmail = fullContent.data;
          if (Array.isArray(fullContent.data.attachments)) {
            attachmentList = fullContent.data.attachments;
          }
        }
      }
    } catch (fetchErr) {
      console.warn(
        `Could not fetch full inbound email body from Resend Receiving API for ${receivingEmailId}:`,
        fetchErr.message
      );
    }

    if (attachmentList.length > 0 && resend.emails?.receiving?.attachments?.list) {
      try {
        const attRes = await callResendWithRetry(() =>
          resend.emails.receiving.attachments.list({
            emailId: receivingEmailId,
          })
        );
        if (Array.isArray(attRes?.data?.data)) {
          attachmentList = attRes.data.data;
        } else if (Array.isArray(attRes?.data)) {
          attachmentList = attRes.data;
        }
      } catch (attErr) {
        console.warn(
          `Could not fetch attachment download URLs for ${receivingEmailId}:`,
          attErr.message
        );
      }
    }
  }

  const rawFrom = Array.isArray(fullEmail.from) ? fullEmail.from[0] : fullEmail.from;
  const parsedFrom = parseEmailIdentity(rawFrom || "");
  const cleanSenderEmail = parsedFrom.email || "unknown@sender.invalid";
  const senderName = parsedFrom.name || cleanSenderEmail.split("@")[0] || "Customer";

  const toList = normalizeAddressList(fullEmail.to);
  const ccList = normalizeAddressList(fullEmail.cc);
  const bccList = normalizeAddressList(fullEmail.bcc);
  const replyToList = normalizeAddressList(fullEmail.reply_to);
  const primaryRecipient = toList[0] || getSenderEmail();
  const effectiveInboundReplyTo = replyToList[0] || cleanSenderEmail;

  const subject = String(fullEmail.subject || "(No Subject)").trim() || "(No Subject)";
  const rawHtml = fullEmail.html || "";
  const bodyText =
    String(fullEmail.text || "").trim() || stripHtmlToText(rawHtml);
  const sanitizedHtml = sanitizeEmailHtml(
    rawHtml || `<p>${escapeHtml(bodyText).replace(/\n/g, "<br>")}</p>`
  );
  const receivedAt = fullEmail.created_at ? new Date(fullEmail.created_at) : new Date();

  const headers = fullEmail.headers || {};
  const inReplyTo =
    headers["in-reply-to"] ||
    headers["In-Reply-To"] ||
    fullEmail.in_reply_to ||
    "";
  const internetMessageId =
    fullEmail.message_id ||
    headers["message-id"] ||
    headers["Message-ID"] ||
    "";

  let matchedConversation = null;
  if (inReplyTo) {
    const cleanReplyRef = String(inReplyTo).replace(/[<>]/g, "").trim();
    const localId = cleanReplyRef.split("@")[0];
    const parentMsg = await EmailMessage.findOne({
      $or: [
        { messageId: cleanReplyRef },
        { messageId: localId },
        { resendEmailId: cleanReplyRef },
        { internetMessageId: inReplyTo },
      ],
    });
    if (parentMsg) {
      matchedConversation = await EmailConversation.findOne({
        conversationId: parentMsg.conversationId,
      });
    }
  }

  if (!matchedConversation) {
    const cnvMatch = subject.match(/\[(CNV-[A-Z0-9-]+)\]/i);
    if (cnvMatch) {
      matchedConversation = await EmailConversation.findOne({
        conversationId: cnvMatch[1].toUpperCase(),
      });
    }
  }

  if (!matchedConversation && cleanSenderEmail !== "unknown@sender.invalid") {
    matchedConversation = await EmailConversation.findOne({
      "customer.email": cleanSenderEmail,
      isArchived: false,
    }).sort({ lastMessageAt: -1 });
  }

  const parsedAttachments = Array.isArray(attachmentList)
    ? attachmentList.map((att) => ({
        filename: att.filename || "attachment",
        contentType: att.content_type || att.contentType || "application/octet-stream",
        size: Number(att.size || 0),
        url: att.download_url || att.url || "",
        resendAttachmentId: att.id || "",
        contentDisposition: att.content_disposition || "",
        contentId: att.content_id || "",
      }))
    : [];

  if (existingEmptyInbound) {
    if (bodyText || sanitizedHtml) {
      existingEmptyInbound.bodyText = bodyText;
      existingEmptyInbound.bodyHtml = sanitizedHtml;
      if (parsedAttachments.length > 0) {
        existingEmptyInbound.attachments = parsedAttachments;
      }
      if (toList.length > 0) existingEmptyInbound.to = toList;
      if (ccList.length > 0) existingEmptyInbound.cc = ccList;
      if (bccList.length > 0) existingEmptyInbound.bcc = bccList;
      await existingEmptyInbound.save();
    }
    return existingEmptyInbound;
  }

  const conversationId = matchedConversation
    ? matchedConversation.conversationId
    : generateUniqueId("CNV");
  const messageId = generateUniqueId("IN");

  if (!matchedConversation) {
    matchedConversation = await EmailConversation.create({
      conversationId,
      subject: truncateSubject(subject),
      customer: {
        name: senderName,
        email: cleanSenderEmail,
      },
      status: "unread",
      source: "direct_inbound",
      unreadCount: 1,
      messageCount: 1,
      latestMessageSnippet: (bodyText || subject).slice(0, 250),
      tags: ["inbound"],
      lastMessageAt: receivedAt,
    });
  } else {
    matchedConversation.status = "unread";
    matchedConversation.unreadCount = (matchedConversation.unreadCount || 0) + 1;
    matchedConversation.messageCount = (matchedConversation.messageCount || 0) + 1;
    matchedConversation.lastMessageAt = receivedAt;
    matchedConversation.latestMessageSnippet = (bodyText || subject).slice(0, 250);
    await matchedConversation.save();
  }

  try {
    const created = await EmailMessage.create({
      messageId,
      conversationId,
      direction: "inbound",
      sender: {
        name: senderName,
        email: cleanSenderEmail,
      },
      recipient: {
        name: getSenderName(),
        email: primaryRecipient,
      },
      to: toList.length ? toList : [primaryRecipient],
      cc: ccList,
      bcc: bccList,
      replyTo: effectiveInboundReplyTo,
      subject,
      bodyText,
      bodyHtml: sanitizedHtml,
      resendEmailId: receivingEmailId,
      status: "received",
      receivedAt,
      createdAt: receivedAt,
      inReplyTo,
      internetMessageId,
      source: "resend_inbound",
      attachments: parsedAttachments,
      headers,
      deliveryEvents: [
        {
          event: "received",
          timestamp: receivedAt,
          data: { email_id: receivingEmailId, to: toList },
        },
      ],
    });
    return created;
  } catch (err) {
    if (err?.code === 11000 && receivingEmailId) {
      return EmailMessage.findOne({ resendEmailId: receivingEmailId, direction: "inbound" });
    }
    throw err;
  }
}

const mapResendLastEventToStatus = (lastEvent = "") => {
  const normalized = String(lastEvent || "").toLowerCase();
  if (["delivered", "bounced", "complained", "delivery_delayed", "failed", "sent", "queued"].includes(normalized)) {
    return normalized;
  }
  if (normalized === "opened" || normalized === "clicked") {
    return "delivered";
  }
  return null;
};

/**
 * Inspect Resend domains, webhooks, and pull inbound/outbound activity via Resend API
 */
export const getResendConfigDiagnostics = async () => {
  const diagnostics = {
    isResendReady: isResendReady(),
    isWebhookSecretConfigured: isWebhookSecretConfigured(),
    senderIdentity: getSenderIdentity(),
    senderEmail: getSenderEmail(),
    adminNotificationEmail: getAdminNotificationEmail(),
    inboundDomain: getInboundEmailDomain(),
    domains: [],
    inboundDomains: [],
    webhooks: [],
    warnings: [],
  };

  if (!isResendReady()) {
    diagnostics.warnings.push("RESEND_API_KEY is not configured.");
    return diagnostics;
  }

  const resend = getResendClient();

  try {
    const domRes = await resend.domains.list();
    if (domRes?.error) {
      diagnostics.warnings.push(`Domains check: ${domRes.error.message}`);
    } else {
      const list = domRes?.data?.data || domRes?.data || [];
      diagnostics.domains = Array.isArray(list)
        ? list.map((d) => ({
            id: d.id,
            name: d.name,
            status: d.status,
            region: d.region,
            capabilities: d.capabilities || null,
          }))
        : [];
      diagnostics.inboundDomains = diagnostics.domains.filter(
        (d) => d.capabilities?.receiving === "enabled" || d.capabilities?.receiving === true
      );
    }
  } catch (err) {
    diagnostics.warnings.push(`Domains check failed: ${err.message}`);
  }

  try {
    const whRes = await resend.webhooks.list();
    if (whRes?.error) {
      diagnostics.warnings.push(`Webhooks check: ${whRes.error.message}`);
    } else {
      const list = whRes?.data?.data || whRes?.data || [];
      diagnostics.webhooks = Array.isArray(list)
        ? list.map((w) => ({
            id: w.id,
            endpoint: w.endpoint,
            status: w.status,
            events: w.events || [],
          }))
        : [];
    }
  } catch (err) {
    diagnostics.warnings.push(`Webhooks check failed: ${err.message}`);
  }

  return diagnostics;
};

export const syncWithResend = async () => {
  if (!isResendReady()) {
    const err = new Error("Resend API key is not configured.");
    err.status = 400;
    throw err;
  }

  const resend = getResendClient();
  const summary = {
    importedInbound: 0,
    importedOutbound: 0,
    updatedStatuses: 0,
    warnings: [],
  };

  // 1. Sync received emails via Resend Receiving API (paginate up to 5 pages)
  try {
    if (resend.emails?.receiving?.list) {
      let afterCursor = undefined;
      for (let pageIdx = 0; pageIdx < 5; pageIdx++) {
        const listOpts = afterCursor ? { limit: 50, after: afterCursor } : { limit: 50 };
        const recvList = await resend.emails.receiving.list(listOpts);
        if (recvList?.error) {
          summary.warnings.push(`Inbound sync: ${recvList.error.message}`);
          break;
        }
        const items = recvList?.data?.data || recvList?.data || [];
        if (!Array.isArray(items) || items.length === 0) break;

        for (const item of items) {
          const emailId = item.id || item.email_id;
          if (!emailId) continue;
          const existing = await EmailMessage.findOne({
            resendEmailId: emailId,
            direction: "inbound",
          }).select("bodyText bodyHtml");
          const needsHydration =
            !existing ||
            (!String(existing.bodyText || "").trim() && !String(existing.bodyHtml || "").trim());
          if (needsHydration) {
            await handleInboundEmailEvent({ ...item, email_id: emailId });
            if (!existing) summary.importedInbound += 1;
            await sleep(250);
          }
        }

        const hasMore = Boolean(recvList?.data?.has_more);
        if (!hasMore) break;
        afterCursor = items[items.length - 1]?.id;
        if (!afterCursor) break;
      }
    }
  } catch (err) {
    summary.warnings.push(`Inbound sync error: ${err.message}`);
  }

  // 2. Sync sent/outbound emails and reconcile statuses from Resend Emails API
  try {
    if (resend.emails?.list) {
      let afterCursor = undefined;
      for (let pageIdx = 0; pageIdx < 5; pageIdx++) {
        const listOpts = afterCursor ? { limit: 50, after: afterCursor } : { limit: 50 };
        const sentList = await resend.emails.list(listOpts);
        if (sentList?.error) {
          summary.warnings.push(`Outbound sync: ${sentList.error.message}`);
          break;
        }
        const items = sentList?.data?.data || sentList?.data || [];
        if (!Array.isArray(items) || items.length === 0) break;

        for (const item of items) {
          const emailId = item.id;
          if (!emailId) continue;

          const mappedStatus = mapResendLastEventToStatus(item.last_event);
          const existing = await EmailMessage.findOne({
            resendEmailId: emailId,
            direction: "outbound",
          });

          if (existing) {
            if (mappedStatus && existing.status !== mappedStatus) {
              existing.status = mappedStatus;
              if (mappedStatus === "delivered" && !existing.deliveredAt) {
                existing.deliveredAt = item.created_at ? new Date(item.created_at) : new Date();
              }
              existing.deliveryEvents.push({
                event: mappedStatus,
                timestamp: new Date(),
                data: { syncedFromResendApi: true, last_event: item.last_event },
              });
              await existing.save();
              summary.updatedStatuses += 1;
            }
            continue;
          }

          let detail = item;
          try {
            const full = await callResendWithRetry(() => resend.emails.get(emailId));
            if (full?.data) detail = full.data;
          } catch {
            // Fallback to list item metadata
          }
          await sleep(250);

          const toList = normalizeAddressList(detail.to);
          const ccList = normalizeAddressList(detail.cc);
          const bccList = normalizeAddressList(detail.bcc);
          const parsedFrom = parseEmailIdentity(detail.from || getSenderIdentity());
          const primaryTo = toList[0] || "";
          const subject = String(detail.subject || "(No Subject)").trim();
          const rawHtml = detail.html || "";
          const bodyText = String(detail.text || "").trim() || stripHtmlToText(rawHtml);
          const createdDate = detail.created_at ? new Date(detail.created_at) : new Date();
          const status = mappedStatus || "sent";

          const convId = generateUniqueId("CNV");
          await EmailConversation.create({
            conversationId: convId,
            subject: truncateSubject(subject),
            customer: {
              name: primaryTo ? primaryTo.split("@")[0] : "Recipient",
              email: primaryTo,
            },
            status: "replied",
            source: "resend_sync",
            unreadCount: 0,
            messageCount: 1,
            latestMessageSnippet: (bodyText || subject).slice(0, 250),
            tags: ["resend-sync"],
            lastMessageAt: createdDate,
          });

          try {
            await EmailMessage.create({
              messageId: generateUniqueId("SYNC"),
              conversationId: convId,
              direction: "outbound",
              sender: {
                name: parsedFrom.name || getSenderName(),
                email: parsedFrom.email || getSenderEmail(),
              },
              recipient: {
                name: primaryTo ? primaryTo.split("@")[0] : "Recipient",
                email: primaryTo,
              },
              to: toList,
              cc: ccList,
              bcc: bccList,
              replyTo: normalizeAddressList(detail.reply_to)[0] || "",
              subject,
              bodyText,
              bodyHtml: sanitizeEmailHtml(rawHtml),
              resendEmailId: emailId,
              status,
              sentAt: createdDate,
              deliveredAt: status === "delivered" ? createdDate : null,
              createdAt: createdDate,
              source: "resend_sync",
              deliveryEvents: [
                {
                  event: status,
                  timestamp: createdDate,
                  data: { syncedFromResendApi: true, last_event: detail.last_event },
                },
              ],
            });
            summary.importedOutbound += 1;
          } catch (dupErr) {
            if (dupErr?.code !== 11000) throw dupErr;
          }
        }

        const hasMore = Boolean(sentList?.data?.has_more);
        if (!hasMore) break;
        afterCursor = items[items.length - 1]?.id;
        if (!afterCursor) break;
      }
    }
  } catch (err) {
    summary.warnings.push(`Outbound sync error: ${err.message}`);
  }

  return summary;
};

export const RESEND_WEBHOOK_EVENTS = [
  "email.sent",
  "email.delivered",
  "email.delivery_delayed",
  "email.bounced",
  "email.complained",
  "email.failed",
  "email.opened",
  "email.clicked",
  "email.received",
];

export const registerResendWebhook = async (endpointUrl) => {
  if (!isResendReady()) {
    const err = new Error("Resend API key is not configured.");
    err.status = 400;
    throw err;
  }

  const cleanUrl = String(endpointUrl || "").trim();
  if (!/^https:\/\/.+/.test(cleanUrl)) {
    const err = new Error("Webhook endpoint must be a public HTTPS URL.");
    err.status = 400;
    throw err;
  }

  const resend = getResendClient();
  const res = await resend.webhooks.create({
    endpoint: cleanUrl,
    events: RESEND_WEBHOOK_EVENTS,
  });

  if (res?.error) {
    const err = new Error(res.error.message || "Failed to register Resend webhook");
    err.status = res.error.statusCode || 400;
    throw err;
  }

  return res.data;
};

export const sendPasswordResetEmail = async ({
  to,
  recipientName = "Admin",
  resetUrl,
  expiresInMinutes = 15,
  adminUser = null,
}) => {
  const html = buildPasswordResetEmailHtml({
    name: recipientName,
    resetUrl,
    expiresInMinutes,
    requestedAt: new Date(),
  });

  const text = [
    `Hello ${recipientName || "Admin"},`,
    "",
    "We received a request to reset your Kraviona Admin password.",
    `Use this link within ${expiresInMinutes} minutes (single use):`,
    resetUrl,
    "",
    "If you did not request this, you can safely ignore this email.",
  ].join("\n");

  return dispatchAndRecordOutboundEmail({
    conversationId: `pwd-reset-${Date.now()}`,
    messageId: generateUniqueId("PWD"),
    to: [to],
    recipientName,
    subject: "Reset Your Kraviona Admin Password",
    html,
    text,
    source: "password_reset",
    adminUser,
    throwOnFailure: true,
  });
};
