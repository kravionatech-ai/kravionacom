import {
  EmailConversation,
  EmailMessage,
  EmailWebhookEvent,
} from "../../models/emails/index.js";
import {
  sendAdminReply,
  sendAdminComposedEmail,
  saveEmailDraft,
  sendTestVerificationEmail,
  retryEmailSend,
  processWebhookPayload,
  getResendConfigDiagnostics,
  syncWithResend,
  registerResendWebhook,
  sanitizeEmailHtml,
} from "../../services/email/emailService.js";
import {
  getResendClient,
  isResendReady,
  isWebhookSecretConfigured,
  getSenderIdentity,
  getAdminNotificationEmail,
  getInboundEmailDomain,
} from "../../services/email/resendClient.js";

const canManageEmails = (user) => user && user.role === "super_admin";

const escapeRegex = (str = "") =>
  String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const handleEmailError = (error, res) => {
  console.error("Email operation error:", error);
  return res.status(error.status || 500).json({
    success: false,
    message: error.message || "Email operation failed",
  });
};

const parsePagination = (query) => {
  const currentPage = Math.max(Number.parseInt(query.page, 10) || 1, 1);
  const perPage = Math.min(Math.max(Number.parseInt(query.limit, 10) || 20, 1), 100);
  return { currentPage, perPage };
};

const buildDateRangeFilter = (dateFrom, dateTo) => {
  const range = {};
  if (dateFrom) {
    const start = new Date(dateFrom);
    if (!Number.isNaN(start.getTime())) {
      range.$gte = start;
    }
  }
  if (dateTo) {
    const end = new Date(dateTo);
    if (!Number.isNaN(end.getTime())) {
      if (String(dateTo).length <= 10) {
        end.setHours(23, 59, 59, 999);
      }
      range.$lte = end;
    }
  }
  return Object.keys(range).length ? range : null;
};

const buildEmailMessageQuery = ({
  tab = "all",
  direction,
  status,
  source,
  search,
  dateFrom,
  dateTo,
}) => {
  const query = {};

  if (tab === "sent") {
    query.direction = "outbound";
    query.status = { $ne: "draft" };
  } else if (tab === "received") {
    query.direction = "inbound";
  } else if (tab === "failed") {
    query.direction = "outbound";
    query.status = { $in: ["failed", "bounced", "complained"] };
  } else if (tab === "drafts") {
    query.status = "draft";
  }

  if (direction && direction !== "all") {
    const normalizedDir = direction.toLowerCase();
    if (normalizedDir === "incoming" || normalizedDir === "inbound") {
      query.direction = "inbound";
    } else if (normalizedDir === "outgoing" || normalizedDir === "outbound") {
      query.direction = "outbound";
    }
  }

  if (status && status !== "all") {
    query.status = status.toLowerCase();
  }

  if (source && source !== "all") {
    query.source = source.toLowerCase();
  }

  const createdRange = buildDateRangeFilter(dateFrom, dateTo);
  if (createdRange) {
    query.createdAt = createdRange;
  }

  if (search && search.trim()) {
    const regex = { $regex: escapeRegex(search.trim()), $options: "i" };
    query.$or = [
      { "sender.email": regex },
      { "sender.name": regex },
      { "recipient.email": regex },
      { "recipient.name": regex },
      { to: regex },
      { cc: regex },
      { bcc: regex },
      { subject: regex },
      { messageId: regex },
      { resendEmailId: regex },
      { bodyText: regex },
    ];
  }

  return query;
};

/**
 * Unified list endpoint for All / Sent / Received / Failed / Draft Emails
 */
export const getEmails = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (!canManageEmails(user)) {
      return res.status(403).json({ success: false, message: "Forbidden: Super Admin only" });
    }

    const query = buildEmailMessageQuery(req.query);
    const { currentPage, perPage } = parsePagination(req.query);

    const [messages, total] = await Promise.all([
      EmailMessage.find(query)
        .select("-__v")
        .sort({ createdAt: -1 })
        .skip((currentPage - 1) * perPage)
        .limit(perPage)
        .populate("sentBy", "name email"),
      EmailMessage.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      data: messages,
      pagination: {
        total,
        page: currentPage,
        limit: perPage,
        totalPages: Math.ceil(total / perPage),
      },
    });
  } catch (error) {
    return handleEmailError(error, res);
  }
};

/**
 * Get single email message with sanitized HTML, attachments, and delivery timeline
 */
export const getEmailById = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (!canManageEmails(user)) {
      return res.status(403).json({ success: false, message: "Forbidden: Super Admin only" });
    }

    const { id } = req.params;
    const msg = await EmailMessage.findOne({
      $or: [
        { messageId: id },
        ...(id.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: id }] : []),
      ],
    })
      .select("-__v")
      .populate("sentBy", "name email");

    if (!msg) {
      return res.status(404).json({ success: false, message: "Email message not found" });
    }

    const obj = msg.toObject();
    obj.bodyHtml = sanitizeEmailHtml(obj.bodyHtml || "");

    return res.status(200).json({
      success: true,
      data: obj,
    });
  } catch (error) {
    return handleEmailError(error, res);
  }
};

/**
 * List email conversations with search, status, source, and date filters
 */
export const getConversations = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (!canManageEmails(user)) {
      return res.status(403).json({ success: false, message: "Forbidden: Super Admin only" });
    }

    const {
      status = "all",
      source,
      search,
      dateFrom,
      dateTo,
    } = req.query;

    const query = {};

    if (status && status !== "all") {
      if (status === "archived") {
        query.isArchived = true;
      } else {
        query.status = status.toLowerCase();
        query.isArchived = false;
      }
    } else {
      query.isArchived = false;
    }

    if (source && source !== "all") {
      query.source = source.toLowerCase();
    }

    const dateRange = buildDateRangeFilter(dateFrom, dateTo);
    if (dateRange) {
      query.lastMessageAt = dateRange;
    }

    if (search && search.trim()) {
      const regex = { $regex: escapeRegex(search.trim()), $options: "i" };
      query.$or = [
        { "customer.name": regex },
        { "customer.email": regex },
        { "customer.phone": regex },
        { subject: regex },
        { conversationId: regex },
        { latestMessageSnippet: regex },
      ];
    }

    const { currentPage, perPage } = parsePagination(req.query);

    const [conversations, total, unreadTotal] = await Promise.all([
      EmailConversation.find(query)
        .select("-__v")
        .sort({ lastMessageAt: -1 })
        .skip((currentPage - 1) * perPage)
        .limit(perPage),
      EmailConversation.countDocuments(query),
      EmailConversation.countDocuments({ status: "unread", isArchived: false }),
    ]);

    return res.status(200).json({
      success: true,
      message: conversations.length ? "Conversations loaded" : "No conversations found",
      data: conversations,
      unreadTotal,
      pagination: {
        total,
        page: currentPage,
        limit: perPage,
        totalPages: Math.ceil(total / perPage),
      },
    });
  } catch (error) {
    return handleEmailError(error, res);
  }
};

/**
 * Get single conversation with full message thread history
 */
export const getConversationById = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (!canManageEmails(user)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }

    const { id } = req.params;

    const conversation = await EmailConversation.findOne({
      $or: [{ conversationId: id }, ...(id.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: id }] : [])],
    }).select("-__v");

    if (!conversation) {
      return res.status(404).json({ success: false, message: "Conversation not found" });
    }

    if (req.query.markRead === "true" && conversation.status === "unread") {
      conversation.status = "read";
      conversation.unreadCount = 0;
      await conversation.save();
    }

    const messages = await EmailMessage.find({
      conversationId: conversation.conversationId,
    })
      .select("-__v")
      .sort({ createdAt: 1 })
      .populate("sentBy", "name email");

    const sanitizedMessages = messages.map((m) => {
      const obj = m.toObject();
      obj.bodyHtml = sanitizeEmailHtml(obj.bodyHtml || "");
      return obj;
    });

    return res.status(200).json({
      success: true,
      data: {
        conversation,
        messages: sanitizedMessages,
      },
    });
  } catch (error) {
    return handleEmailError(error, res);
  }
};

/**
 * Update conversation status, archive flag, or notes
 */
export const updateConversation = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (!canManageEmails(user)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }

    const { id } = req.params;
    const { status, isArchived, notes, tags } = req.body;

    const updates = {};
    if (status !== undefined) {
      updates.status = status;
      if (status === "read") updates.unreadCount = 0;
    }
    if (isArchived !== undefined) updates.isArchived = Boolean(isArchived);
    if (notes !== undefined) updates.notes = String(notes);
    if (Array.isArray(tags)) updates.tags = tags;

    const conversation = await EmailConversation.findOneAndUpdate(
      {
        $or: [{ conversationId: id }, ...(id.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: id }] : [])],
      },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!conversation) {
      return res.status(404).json({ success: false, message: "Conversation not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Conversation updated",
      data: conversation,
    });
  } catch (error) {
    return handleEmailError(error, res);
  }
};

/**
 * Delete an entire conversation and its associated email messages
 */
export const deleteConversation = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (!canManageEmails(user)) {
      return res.status(403).json({ success: false, message: "Forbidden: Super Admin only" });
    }

    const { id } = req.params;
    const conversation = await EmailConversation.findOne({
      $or: [{ conversationId: id }, ...(id.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: id }] : [])],
    });

    if (!conversation) {
      return res.status(404).json({ success: false, message: "Conversation not found" });
    }

    await EmailMessage.deleteMany({ conversationId: conversation.conversationId });
    await EmailConversation.deleteOne({ _id: conversation._id });

    return res.status(200).json({
      success: true,
      message: "Conversation and its emails deleted",
    });
  } catch (error) {
    return handleEmailError(error, res);
  }
};

/**
 * Super Admin reply directly to an existing conversation
 */
export const postReply = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (!canManageEmails(user)) {
      return res.status(403).json({ success: false, message: "Forbidden: Super Admin only" });
    }

    const { id } = req.params;
    const { replyText, replyHtml, cc, bcc } = req.body;

    if (!replyText && !replyHtml) {
      return res.status(400).json({
        success: false,
        message: "Reply content cannot be empty",
      });
    }

    const conversation = await EmailConversation.findOne({
      $or: [{ conversationId: id }, ...(id.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: id }] : [])],
    });

    if (!conversation) {
      return res.status(404).json({ success: false, message: "Conversation not found" });
    }

    const createdReply = await sendAdminReply({
      conversationId: conversation.conversationId,
      replyText: String(replyText || "").trim(),
      replyHtml: replyHtml || "",
      cc,
      bcc,
      adminUser: user,
    });

    return res.status(201).json({
      success: true,
      message: "Reply sent successfully",
      data: createdReply,
    });
  } catch (error) {
    return handleEmailError(error, res);
  }
};

/**
 * Super Admin composes a brand new email (supports CC, BCC, and sending an existing draft)
 */
export const composeEmail = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (!canManageEmails(user)) {
      return res.status(403).json({ success: false, message: "Forbidden: Super Admin only" });
    }

    const { draftId, to, cc, bcc, recipientName, subject, bodyText, bodyHtml } = req.body;

    const result = await sendAdminComposedEmail({
      draftId,
      to,
      cc,
      bcc,
      recipientName,
      subject,
      bodyText,
      bodyHtml,
      adminUser: user,
    });

    return res.status(201).json({
      success: true,
      message: "Email sent successfully",
      data: result,
    });
  } catch (error) {
    return handleEmailError(error, res);
  }
};

/**
 * Save or update an email draft
 */
export const saveDraft = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (!canManageEmails(user)) {
      return res.status(403).json({ success: false, message: "Forbidden: Super Admin only" });
    }

    const draftId = req.params.id || req.body.draftId || null;
    const { to, cc, bcc, recipientName, subject, bodyText, bodyHtml } = req.body;

    const draft = await saveEmailDraft({
      draftId,
      to,
      cc,
      bcc,
      recipientName,
      subject,
      bodyText,
      bodyHtml,
      adminUser: user,
    });

    return res.status(draftId ? 200 : 201).json({
      success: true,
      message: draftId ? "Draft updated" : "Draft saved",
      data: draft,
    });
  } catch (error) {
    return handleEmailError(error, res);
  }
};

/**
 * Send an existing saved draft
 */
export const sendDraft = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (!canManageEmails(user)) {
      return res.status(403).json({ success: false, message: "Forbidden: Super Admin only" });
    }

    const draft = await EmailMessage.findById(req.params.id);
    if (!draft) {
      return res.status(404).json({ success: false, message: "Draft not found" });
    }
    if (draft.status !== "draft") {
      return res.status(400).json({ success: false, message: "Message is not a draft" });
    }

    const recipients =
      Array.isArray(draft.to) && draft.to.length > 0
        ? draft.to
        : draft.recipient?.email
        ? [draft.recipient.email]
        : [];

    const result = await sendAdminComposedEmail({
      draftId: draft._id,
      to: req.body?.to || recipients,
      cc: req.body?.cc ?? draft.cc,
      bcc: req.body?.bcc ?? draft.bcc,
      recipientName: req.body?.recipientName ?? draft.recipient?.name,
      subject: req.body?.subject ?? draft.subject,
      bodyText: req.body?.bodyText ?? draft.bodyText,
      bodyHtml: req.body?.bodyHtml ?? draft.bodyHtml,
      adminUser: user,
    });

    return res.status(200).json({
      success: true,
      message: "Draft sent successfully",
      data: result,
    });
  } catch (error) {
    return handleEmailError(error, res);
  }
};

/**
 * Super Admin retries sending a failed email
 */
export const retryEmail = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (!canManageEmails(user)) {
      return res.status(403).json({ success: false, message: "Forbidden: Super Admin only" });
    }

    const { id } = req.params;
    const retriedMsg = await retryEmailSend(id, user);

    return res.status(200).json({
      success: true,
      message: "Email re-sent successfully",
      data: retriedMsg,
    });
  } catch (error) {
    return handleEmailError(error, res);
  }
};

/**
 * Delete a single email message and update parent conversation metadata
 */
export const deleteEmail = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (!canManageEmails(user)) {
      return res.status(403).json({ success: false, message: "Forbidden: Super Admin only" });
    }

    const { id } = req.params;
    const msg = await EmailMessage.findOne({
      $or: [
        { messageId: id },
        ...(id.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: id }] : []),
      ],
    });

    if (!msg) {
      return res.status(404).json({ success: false, message: "Email message not found" });
    }

    const { conversationId } = msg;
    await EmailMessage.deleteOne({ _id: msg._id });

    const remaining = await EmailMessage.find({ conversationId })
      .sort({ createdAt: -1 })
      .limit(1);
    const totalRemaining = await EmailMessage.countDocuments({ conversationId });

    if (totalRemaining === 0) {
      await EmailConversation.deleteOne({ conversationId });
    } else if (remaining[0]) {
      await EmailConversation.findOneAndUpdate(
        { conversationId },
        {
          $set: {
            messageCount: totalRemaining,
            lastMessageAt: remaining[0].createdAt,
            latestMessageSnippet: (remaining[0].bodyText || remaining[0].subject || "").slice(0, 250),
          },
        }
      );
    }

    return res.status(200).json({
      success: true,
      message: "Email deleted successfully",
    });
  } catch (error) {
    return handleEmailError(error, res);
  }
};

/**
 * Get all sent outbound emails (excluding drafts) with delivery tracking status
 */
export const getSentEmails = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (!canManageEmails(user)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }

    const query = buildEmailMessageQuery({ ...req.query, tab: "sent" });
    const { currentPage, perPage } = parsePagination(req.query);

    const [messages, total] = await Promise.all([
      EmailMessage.find(query)
        .select("-__v")
        .sort({ createdAt: -1 })
        .skip((currentPage - 1) * perPage)
        .limit(perPage)
        .populate("sentBy", "name email"),
      EmailMessage.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      data: messages,
      pagination: {
        total,
        page: currentPage,
        limit: perPage,
        totalPages: Math.ceil(total / perPage),
      },
    });
  } catch (error) {
    return handleEmailError(error, res);
  }
};

/**
 * Get all received inbound emails
 */
export const getReceivedEmails = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (!canManageEmails(user)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }

    const query = buildEmailMessageQuery({ ...req.query, tab: "received" });
    const { currentPage, perPage } = parsePagination(req.query);

    const [messages, total] = await Promise.all([
      EmailMessage.find(query)
        .select("-__v")
        .sort({ receivedAt: -1, createdAt: -1 })
        .skip((currentPage - 1) * perPage)
        .limit(perPage),
      EmailMessage.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      data: messages,
      pagination: {
        total,
        page: currentPage,
        limit: perPage,
        totalPages: Math.ceil(total / perPage),
      },
    });
  } catch (error) {
    return handleEmailError(error, res);
  }
};

/**
 * Get all failed / bounced / complained outbound emails
 */
export const getFailedEmails = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (!canManageEmails(user)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }

    const query = buildEmailMessageQuery({ ...req.query, tab: "failed" });
    const { currentPage, perPage } = parsePagination(req.query);

    const [messages, total] = await Promise.all([
      EmailMessage.find(query)
        .select("-__v")
        .sort({ createdAt: -1 })
        .skip((currentPage - 1) * perPage)
        .limit(perPage)
        .populate("sentBy", "name email"),
      EmailMessage.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      data: messages,
      pagination: {
        total,
        page: currentPage,
        limit: perPage,
        totalPages: Math.ceil(total / perPage),
      },
    });
  } catch (error) {
    return handleEmailError(error, res);
  }
};

/**
 * Get all draft emails
 */
export const getDraftEmails = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (!canManageEmails(user)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }

    const query = buildEmailMessageQuery({ ...req.query, tab: "drafts" });
    const { currentPage, perPage } = parsePagination(req.query);

    const [messages, total] = await Promise.all([
      EmailMessage.find(query)
        .select("-__v")
        .sort({ updatedAt: -1, createdAt: -1 })
        .skip((currentPage - 1) * perPage)
        .limit(perPage)
        .populate("sentBy", "name email"),
      EmailMessage.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      data: messages,
      pagination: {
        total,
        page: currentPage,
        limit: perPage,
        totalPages: Math.ceil(total / perPage),
      },
    });
  } catch (error) {
    return handleEmailError(error, res);
  }
};

/**
 * Securely resolve an inbound attachment download URL from Resend without exposing the API key
 */
export const getAttachmentDownloadUrl = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (!canManageEmails(user)) {
      return res.status(403).json({ success: false, message: "Forbidden: Super Admin only" });
    }

    const { id, attachmentId } = req.params;
    const msg = await EmailMessage.findOne({
      $or: [{ messageId: id }, ...(id.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: id }] : [])],
    });

    if (!msg) {
      return res.status(404).json({ success: false, message: "Email not found" });
    }

    const attachment = msg.attachments?.find(
      (att) => att.resendAttachmentId === attachmentId || att.filename === attachmentId
    );
    if (!attachment) {
      return res.status(404).json({ success: false, message: "Attachment not found" });
    }

    let downloadUrl = attachment.url || "";
    if (isResendReady() && msg.resendEmailId && attachment.resendAttachmentId) {
      try {
        const resend = getResendClient();
        if (resend.emails?.receiving?.attachments?.get) {
          const fresh = await resend.emails.receiving.attachments.get({
            emailId: msg.resendEmailId,
            id: attachment.resendAttachmentId,
          });
          if (fresh?.data?.download_url) {
            downloadUrl = fresh.data.download_url;
          }
        }
      } catch (err) {
        console.warn("Could not refresh Resend attachment URL:", err.message);
      }
    }

    if (!downloadUrl) {
      return res.status(404).json({
        success: false,
        message: "Attachment download URL is unavailable",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        filename: attachment.filename,
        contentType: attachment.contentType,
        downloadUrl,
      },
    });
  } catch (error) {
    return handleEmailError(error, res);
  }
};

/**
 * Comprehensive Email stats for Super Admin inbox & Email Management
 */
export const getEmailStats = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (!canManageEmails(user)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }

    const [
      totalConversations,
      unreadCount,
      repliedCount,
      archivedCount,
      allEmailsCount,
      sentCount,
      deliveredCount,
      receivedCount,
      failedCount,
      draftCount,
      webhookEventsCount,
    ] = await Promise.all([
      EmailConversation.countDocuments({ isArchived: false }),
      EmailConversation.countDocuments({ status: "unread", isArchived: false }),
      EmailConversation.countDocuments({ status: "replied", isArchived: false }),
      EmailConversation.countDocuments({ isArchived: true }),
      EmailMessage.countDocuments({}),
      EmailMessage.countDocuments({ direction: "outbound", status: { $ne: "draft" } }),
      EmailMessage.countDocuments({ direction: "outbound", status: "delivered" }),
      EmailMessage.countDocuments({ direction: "inbound" }),
      EmailMessage.countDocuments({
        direction: "outbound",
        status: { $in: ["failed", "bounced", "complained"] },
      }),
      EmailMessage.countDocuments({ status: "draft" }),
      EmailWebhookEvent.countDocuments({}),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        totalConversations,
        unreadCount,
        repliedCount,
        archivedCount,
        allEmailsCount,
        sentCount,
        deliveredCount,
        receivedCount,
        failedCount,
        draftCount,
        webhookEventsCount,
        isResendReady: isResendReady(),
        isWebhookSecretConfigured: isWebhookSecretConfigured(),
        senderIdentity: getSenderIdentity(),
        adminNotificationEmail: getAdminNotificationEmail(),
        inboundDomain: getInboundEmailDomain(),
      },
    });
  } catch (error) {
    return handleEmailError(error, res);
  }
};

/**
 * Inspect Resend domains, webhooks, and inbound setup status
 */
export const getResendConfig = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (!canManageEmails(user)) {
      return res.status(403).json({ success: false, message: "Forbidden: Super Admin only" });
    }

    const diagnostics = await getResendConfigDiagnostics();
    return res.status(200).json({
      success: true,
      data: diagnostics,
    });
  } catch (error) {
    return handleEmailError(error, res);
  }
};

/**
 * Sync received and sent emails from Resend API into MongoDB
 */
export const syncResend = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (!canManageEmails(user)) {
      return res.status(403).json({ success: false, message: "Forbidden: Super Admin only" });
    }

    const summary = await syncWithResend();
    return res.status(200).json({
      success: true,
      message: `Synced with Resend (${summary.importedInbound} received, ${summary.importedOutbound} outbound, ${summary.updatedStatuses} status updates).`,
      data: summary,
    });
  } catch (error) {
    return handleEmailError(error, res);
  }
};

/**
 * Register a Resend webhook endpoint via Resend API
 */
export const registerWebhook = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (!canManageEmails(user)) {
      return res.status(403).json({ success: false, message: "Forbidden: Super Admin only" });
    }

    const data = await registerResendWebhook(req.body?.endpoint);
    return res.status(201).json({
      success: true,
      message: "Resend webhook registered. Add signing_secret as RESEND_WEBHOOK_SECRET in your backend environment.",
      data,
    });
  } catch (error) {
    return handleEmailError(error, res);
  }
};

/**
 * Super Admin test email sending to verify Resend setup (persisted in DB)
 */
export const testSendEmail = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ success: false, message: "Unauthorized" });
    if (!canManageEmails(user)) {
      return res.status(403).json({ success: false, message: "Forbidden: Super Admin only" });
    }

    const { emailMessage, resendData } = await sendTestVerificationEmail({
      to: req.body?.to,
      adminUser: user,
    });

    return res.status(200).json({
      success: true,
      message: `Test email sent to ${emailMessage.recipient.email}`,
      data: {
        ...resendData,
        emailMessage,
      },
    });
  } catch (error) {
    return handleEmailError(error, res);
  }
};

/**
 * Resend Webhook handler for delivery, bounce, delay, failure, complaint, and receiving events
 */
export const handleResendWebhook = async (req, res) => {
  try {
    const rawBody = req.rawBody || Buffer.from(JSON.stringify(req.body));
    const headers = req.headers;
    const parsedBody = req.body;

    const result = await processWebhookPayload({
      rawBody,
      headers,
      parsedBody,
    });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Webhook processing error:", error.message);
    const statusCode = error.status || 400;
    return res.status(statusCode).json({
      success: false,
      message: error.message || "Webhook processing failed",
    });
  }
};
