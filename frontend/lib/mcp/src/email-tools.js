import { assertWriteAllowed } from "./config.js";

const jsonResult = (data) => ({
  content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
  structuredContent: data,
});

const errorResult = (error) => ({
  isError: true,
  content: [
    {
      type: "text",
      text: `Error: ${error?.message || "Unknown email MCP operation error"}`,
    },
  ],
});

const formatMessageSummary = (msg = {}) => ({
  id: msg._id || msg.id,
  messageId: msg.messageId,
  conversationId: msg.conversationId,
  direction: msg.direction,
  status: msg.status,
  from: msg.from?.email || msg.from,
  to: msg.to?.length ? msg.to : msg.recipient?.email ? [msg.recipient.email] : [],
  cc: msg.cc || [],
  bcc: msg.bcc || [],
  subject: msg.subject,
  snippet:
    msg.snippet ||
    msg.textSnippet ||
    String(msg.bodyText || msg.bodyHtml || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 220),
  createdAt: msg.createdAt,
  sentAt: msg.sentAt,
  receivedAt: msg.receivedAt,
});

const formatConversationSummary = (conv = {}) => ({
  id: conv._id || conv.id,
  conversationId: conv.conversationId,
  subject: conv.subject,
  status: conv.status,
  isArchived: Boolean(conv.isArchived),
  source: conv.source,
  customer: conv.customer || {},
  messageCount: conv.messageCount,
  latestMessageSnippet: conv.latestMessageSnippet,
  lastMessageAt: conv.lastMessageAt,
  priority: conv.priority,
});

export const EMAIL_MCP_TOOLS = [
  {
    name: "get_email_stats",
    description:
      "Get Kraviona mailbox summary metrics (total/unread conversations, sent, received, failed, drafts) and sender configuration status.",
    annotations: { readOnlyHint: true, openWorldHint: false },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
  },
  {
    name: "list_email_messages",
    description:
      "Read and search Kraviona emails across folders: all messages, received inbox ('received'), sent outbound ('sent'), failed/bounced ('failed'), or drafts ('drafts').",
    annotations: { readOnlyHint: true, openWorldHint: false },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        tab: {
          type: "string",
          enum: ["all", "received", "inbox", "sent", "failed", "drafts"],
          description: "Folder/tab to read. Use 'received' for inbox or 'sent' for sent mail.",
        },
        search: { type: "string", description: "Search by subject, email address, or content." },
        status: {
          type: "string",
          description: "Filter delivery status (e.g. sent, delivered, received, draft, failed, bounced).",
        },
        dateFrom: { type: "string", description: "Start date (YYYY-MM-DD or ISO)." },
        dateTo: { type: "string", description: "End date (YYYY-MM-DD or ISO)." },
        page: { type: "integer", minimum: 1, default: 1 },
        limit: { type: "integer", minimum: 1, maximum: 50, default: 20 },
      },
    },
  },
  {
    name: "read_email_message",
    description:
      "Read the complete content of a specific email message (full text, sanitized HTML, sender, recipients, CC/BCC, delivery timeline, and attachment metadata).",
    annotations: { readOnlyHint: true, openWorldHint: false },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["id"],
      properties: {
        id: {
          type: "string",
          description: "The MongoDB _id or messageId of the email.",
        },
      },
    },
  },
  {
    name: "list_email_conversations",
    description:
      "List and search Kraviona email conversation threads (customer inquiries, support threads, outbound threads).",
    annotations: { readOnlyHint: true, openWorldHint: false },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        status: {
          type: "string",
          enum: ["all", "unread", "read", "resolved", "archived"],
          default: "all",
        },
        search: { type: "string", description: "Search by sender name, email, phone, or subject." },
        source: { type: "string", description: "Optional source filter (e.g. contact, email, lead)." },
        dateFrom: { type: "string" },
        dateTo: { type: "string" },
        page: { type: "integer", minimum: 1, default: 1 },
        limit: { type: "integer", minimum: 1, maximum: 50, default: 20 },
      },
    },
  },
  {
    name: "read_email_conversation",
    description:
      "Read a full email conversation thread including chronological inbound and outbound messages.",
    annotations: { readOnlyHint: true, openWorldHint: false },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["id"],
      properties: {
        id: {
          type: "string",
          description: "The MongoDB _id or conversationId of the thread.",
        },
      },
    },
  },
  {
    name: "send_email",
    description:
      "Compose and immediately send a brand-new email via Kraviona's Resend-backed mail system. Supports single/multiple To, CC, BCC, plain text, HTML body, or sending a saved draftId.",
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        to: {
          description: "Recipient email address(es): string or array of emails.",
          oneOf: [
            { type: "string" },
            { type: "array", items: { type: "string" }, minItems: 1 },
          ],
        },
        cc: {
          oneOf: [
            { type: "string" },
            { type: "array", items: { type: "string" } },
          ],
        },
        bcc: {
          oneOf: [
            { type: "string" },
            { type: "array", items: { type: "string" } },
          ],
        },
        recipientName: { type: "string", description: "Optional recipient display name." },
        subject: { type: "string", description: "Email subject line." },
        bodyText: { type: "string", description: "Plain text email body." },
        bodyHtml: { type: "string", description: "Optional formatted HTML body." },
        draftId: { type: "string", description: "Optional existing draft _id to send." },
      },
    },
  },
  {
    name: "reply_to_email_conversation",
    description:
      "Send a reply inside an existing Kraviona email conversation thread.",
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["id"],
      properties: {
        id: { type: "string", description: "Conversation _id or conversationId." },
        replyText: { type: "string", description: "Plain text reply content." },
        replyHtml: { type: "string", description: "Optional HTML reply content." },
        cc: {
          oneOf: [
            { type: "string" },
            { type: "array", items: { type: "string" } },
          ],
        },
        bcc: {
          oneOf: [
            { type: "string" },
            { type: "array", items: { type: "string" } },
          ],
        },
      },
    },
  },
  {
    name: "save_email_draft",
    description:
      "Save a new email draft or update an existing draft without sending it yet.",
    annotations: { readOnlyHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        draftId: { type: "string", description: "Existing draft _id to update (omit to create new)." },
        to: {
          oneOf: [
            { type: "string" },
            { type: "array", items: { type: "string" } },
          ],
        },
        cc: {
          oneOf: [
            { type: "string" },
            { type: "array", items: { type: "string" } },
          ],
        },
        bcc: {
          oneOf: [
            { type: "string" },
            { type: "array", items: { type: "string" } },
          ],
        },
        recipientName: { type: "string" },
        subject: { type: "string" },
        bodyText: { type: "string" },
        bodyHtml: { type: "string" },
      },
    },
  },
  {
    name: "send_email_draft",
    description: "Send a previously saved email draft by its draftId.",
    annotations: { readOnlyHint: false, openWorldHint: true },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["draftId"],
      properties: {
        draftId: { type: "string" },
        to: {
          oneOf: [
            { type: "string" },
            { type: "array", items: { type: "string" } },
          ],
        },
        cc: {
          oneOf: [
            { type: "string" },
            { type: "array", items: { type: "string" } },
          ],
        },
        bcc: {
          oneOf: [
            { type: "string" },
            { type: "array", items: { type: "string" } },
          ],
        },
        subject: { type: "string" },
        bodyText: { type: "string" },
        bodyHtml: { type: "string" },
      },
    },
  },
  {
    name: "update_email_conversation_status",
    description:
      "Update a conversation's status ('read', 'unread', 'resolved', 'open'), priority, or archived flag.",
    annotations: { readOnlyHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["id"],
      properties: {
        id: { type: "string", description: "Conversation _id or conversationId." },
        status: { type: "string", enum: ["unread", "read", "resolved", "open"] },
        isArchived: { type: "boolean" },
        priority: { type: "string", enum: ["low", "normal", "high", "urgent"] },
      },
    },
  },
  {
    name: "retry_failed_email",
    description: "Retry sending a failed outbound email message.",
    annotations: { readOnlyHint: false, openWorldHint: true },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["id"],
      properties: {
        id: { type: "string", description: "Failed EmailMessage _id or messageId." },
      },
    },
  },
];

export const createEmailToolHandler = (emailApiClient) => async (name, args = {}) => {
  try {
    switch (name) {
      case "get_email_stats": {
        const [stats, senderConfig] = await Promise.all([
          emailApiClient.getEmailStats(),
          emailApiClient.getEmailConfig().catch(() => null),
        ]);
        return jsonResult({ stats, senderConfig });
      }

      case "list_email_messages": {
        const res = await emailApiClient.listMessages(args);
        return jsonResult({
          tab: args.tab || "all",
          count: res.messages.length,
          pagination: res.pagination,
          messages: res.messages.map(formatMessageSummary),
        });
      }

      case "read_email_message": {
        const msg = await emailApiClient.getMessage(args.id);
        return jsonResult(msg);
      }

      case "list_email_conversations": {
        const res = await emailApiClient.listConversations(args);
        return jsonResult({
          unreadTotal: res.unreadTotal,
          count: res.conversations.length,
          pagination: res.pagination,
          conversations: res.conversations.map(formatConversationSummary),
        });
      }

      case "read_email_conversation": {
        const thread = await emailApiClient.getConversation(args.id);
        return jsonResult(thread);
      }

      case "send_email": {
        assertWriteAllowed("send emails");
        const sent = await emailApiClient.composeEmail(args);
        return jsonResult({
          status: "sent",
          message: "Email sent successfully",
          data: formatMessageSummary(sent?.message || sent),
        });
      }

      case "reply_to_email_conversation": {
        assertWriteAllowed("reply to email conversations");
        const reply = await emailApiClient.replyToConversation(args.id, args);
        return jsonResult({
          status: "replied",
          message: "Reply sent successfully",
          data: reply,
        });
      }

      case "save_email_draft": {
        assertWriteAllowed("save email drafts");
        const draft = await emailApiClient.saveDraft(args);
        return jsonResult({
          status: "draft_saved",
          draft: formatMessageSummary(draft),
        });
      }

      case "send_email_draft": {
        assertWriteAllowed("send email drafts");
        const sent = await emailApiClient.sendDraft(args.draftId, args);
        return jsonResult({
          status: "sent",
          message: "Draft sent successfully",
          data: sent,
        });
      }

      case "update_email_conversation_status": {
        assertWriteAllowed("update email conversations");
        const { id, ...updates } = args;
        const updated = await emailApiClient.updateConversation(id, updates);
        return jsonResult({
          status: "updated",
          conversation: formatConversationSummary(updated),
        });
      }

      case "retry_failed_email": {
        assertWriteAllowed("retry failed emails");
        const retried = await emailApiClient.retryEmail(args.id);
        return jsonResult({
          status: "retried",
          data: retried,
        });
      }

      default:
        throw new Error(`Unknown email MCP tool: ${name}`);
    }
  } catch (error) {
    return errorResult(error);
  }
};
