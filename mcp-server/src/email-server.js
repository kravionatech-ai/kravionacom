import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import {
  CallToolRequestSchema,
  GetPromptRequestSchema,
  ListPromptsRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { config } from "./config.js";
import { KravionaEmailApiClient } from "./email-api-client.js";
import { createEmailToolHandler, EMAIL_MCP_TOOLS } from "./email-tools.js";

const EMAIL_SERVER_INSTRUCTIONS = `You are connected to the Kraviona Email Read & Send MCP Server.

Key Capabilities:
1. Read Inbox & Sent Emails: Use \`list_email_messages\` (with tab="received" for inbox or tab="sent" for sent outbound emails), \`read_email_message\`, \`list_email_conversations\`, and \`read_email_conversation\`.
2. Send & Reply to Emails: Use \`send_email\` to compose a new outbound email (to/cc/bcc/subject/bodyText/bodyHtml) or \`reply_to_email_conversation\` to answer inside an active thread.
3. Safe Drafting: When asked to draft an email first, use \`save_email_draft\` and review it before calling \`send_email_draft\`.
4. Confirm recipients, subject, and body before sending live external emails unless explicitly instructed to send immediately.
5. Only Kraviona super_admin accounts are authorized to access or send Kraviona emails.`;

const EMAIL_GUIDE_MARKDOWN = `# Kraviona Email Read & Send MCP Guide

## Available Tools
- **Read Folders**: \`list_email_messages\` supports \`tab\`: \`"all"\`, \`"received"\` (inbox), \`"sent"\` (sent mail), \`"failed"\`, \`"drafts"\`.
- **Read Full Message**: \`read_email_message({ id })\` returns headers, recipients, CC/BCC, bodyText, sanitized bodyHtml, and delivery events.
- **Threads / Conversations**: \`list_email_conversations\` & \`read_email_conversation({ id })\` show grouped inquiry/reply threads.
- **Send New Email**: \`send_email({ to, cc?, bcc?, recipientName?, subject, bodyText, bodyHtml? })\` sends from the configured Kraviona Resend sender identity.
- **Reply in Thread**: \`reply_to_email_conversation({ id, replyText, replyHtml?, cc?, bcc? })\` appends and sends inside the thread.
- **Drafts**: \`save_email_draft\` creates/updates a draft; \`send_email_draft({ draftId })\` sends it.
`;

export const EMAIL_RESOURCES = [
  {
    uri: "kraviona://email/guide",
    name: "Kraviona Email Read & Send MCP Guide",
    description: "Folders, threading, drafting, and sending workflow for Kraviona Email MCP.",
    mimeType: "text/markdown",
  },
];

export const EMAIL_PROMPTS = [
  {
    name: "kraviona-inbox-triage",
    description: "Summarize unread inbox emails and draft helpful replies.",
    arguments: [],
  },
];

export const createEmailMcpServer = (apiClient = new KravionaEmailApiClient()) => {
  const server = new Server(
    { name: "kraviona-email-mcp", version: config.version },
    {
      capabilities: {
        tools: {},
        resources: {},
        prompts: {},
      },
      instructions: EMAIL_SERVER_INSTRUCTIONS,
    },
  );

  const handleTool = createEmailToolHandler(apiClient);

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: EMAIL_MCP_TOOLS,
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    return await handleTool(name, args || {});
  });

  server.setRequestHandler(ListResourcesRequestSchema, async () => ({
    resources: EMAIL_RESOURCES,
  }));

  server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
    const { uri } = request.params;
    if (uri === "kraviona://email/guide") {
      return {
        contents: [
          {
            uri,
            mimeType: "text/markdown",
            text: EMAIL_GUIDE_MARKDOWN,
          },
        ],
      };
    }
    throw new Error(`Unknown email resource URI: ${uri}`);
  });

  server.setRequestHandler(ListPromptsRequestSchema, async () => ({
    prompts: EMAIL_PROMPTS,
  }));

  server.setRequestHandler(GetPromptRequestSchema, async (request) => {
    if (request.params.name !== "kraviona-inbox-triage") {
      throw new Error(`Unknown prompt: ${request.params.name}`);
    }
    return {
      description: "Summarize unread inbox threads and prepare drafts cleanly.",
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: [
              "Inspect my Kraviona email inbox:",
              "1. Call `get_email_stats` and `list_email_conversations` with `status: 'unread'` plus `list_email_messages` (`tab: 'received'`, `limit: 10`).",
              "2. Summarize key inbound messages (sender, subject, urgency).",
              "3. Propose replies and wait for my confirmation before calling `send_email` or `reply_to_email_conversation` (or save drafts with `save_email_draft`).",
            ].join("\n"),
          },
        },
      ],
    };
  });

  return server;
};
