import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import {
  CallToolRequestSchema,
  GetPromptRequestSchema,
  ListPromptsRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { KravionaBlogApiClient } from "./api-client.js";
import { config } from "./config.js";
import {
  BLOG_GUIDELINES_MARKDOWN,
  BLOG_POST_FIELD_GUIDE,
} from "./guidelines.js";
import { createBlogPostInputSchema } from "./schema.js";
import { BLOG_MCP_TOOLS, createToolHandler } from "./tools.js";

const SERVER_INSTRUCTIONS = `You are connected to the Kraviona Blog-Only MCP Server (contentType="blog" strictly).
Before creating or optimizing any blog post:
1. Call get_blog_guidelines (or read kraviona://guidelines/blog-aeo-seo-geo) for full SEO, AEO, GEO, and E-E-A-T field requirements.
2. Call list_blog_categories to pick a valid published category.
3. Call list_blog_posts to avoid topic cannibalization and identify relatedPosts / internal link targets.
4. Populate ALL SEO (title, slug, metaTitle, metaDescription, focusKeywords, keywords, semanticKeywords, primaryTopicCluster, supportingTopicClusters, canonicalUrl, schemaType, featuredImage+altText, OG/Twitter tags), AEO (quickAnswer, faqSchema, tableOfContents, 2+ H2s), GEO (keyTakeaways, sources, statistics, 800+ word depth), and E-E-A-T (reviewedBy, lastReviewedAt, contentSourceType) fields.
5. Verify a 90+/100 score using audit_blog_post before setting status="published". Never change a published post's slug unless explicitly intended.`;

export const RESOURCES = [
  {
    uri: "kraviona://guidelines/blog-aeo-seo-geo",
    name: "Kraviona Blog AEO, SEO, GEO & E-E-A-T Playbook",
    description:
      "Complete guidelines, character limits, and scoring criteria for Kraviona blog posts.",
    mimeType: "text/markdown",
  },
  {
    uri: "kraviona://schema/blog-post",
    name: "Kraviona Blog Post JSON Schema & Field Reference",
    description:
      "Full JSON Schema and field-by-field reference matching backend/src/models/blog/post.model.js.",
    mimeType: "application/json",
  },
];

export const PROMPTS = [
  {
    name: "blog-aeo-seo-geo-writer",
    description:
      "Write or optimize a Kraviona blog post following the complete SEO, AEO, GEO, and E-E-A-T checklist.",
    arguments: [
      {
        name: "topic",
        description: "Primary blog topic or target keyword.",
        required: true,
      },
      {
        name: "category",
        description: "Target blog category slug (optional).",
        required: false,
      },
    ],
  },
];

export const createBlogMcpServer = (apiClient = new KravionaBlogApiClient()) => {
  const server = new Server(
    { name: config.name, version: config.version },
    {
      capabilities: {
        tools: {},
        resources: {},
        prompts: {},
      },
      instructions: SERVER_INSTRUCTIONS,
    },
  );

  const handleTool = createToolHandler(apiClient);

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: BLOG_MCP_TOOLS,
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    return await handleTool(name, args || {});
  });

  server.setRequestHandler(ListResourcesRequestSchema, async () => ({
    resources: RESOURCES,
  }));

  server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
    const { uri } = request.params;
    if (uri === "kraviona://guidelines/blog-aeo-seo-geo") {
      return {
        contents: [
          {
            uri,
            mimeType: "text/markdown",
            text: BLOG_GUIDELINES_MARKDOWN,
          },
        ],
      };
    }
    if (uri === "kraviona://schema/blog-post") {
      return {
        contents: [
          {
            uri,
            mimeType: "application/json",
            text: JSON.stringify(
              {
                fields: BLOG_POST_FIELD_GUIDE,
                createSchema: createBlogPostInputSchema,
              },
              null,
              2,
            ),
          },
        ],
      };
    }
    throw new Error(`Unknown resource URI: ${uri}`);
  });

  server.setRequestHandler(ListPromptsRequestSchema, async () => ({
    prompts: PROMPTS,
  }));

  server.setRequestHandler(GetPromptRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    if (name !== "blog-aeo-seo-geo-writer") {
      throw new Error(`Unknown prompt: ${name}`);
    }
    const topic = args?.topic || "<topic>";
    const category = args?.category || "<choose via list_blog_categories>";
    return {
      description: `Write a 90+/100 SEO, AEO, GEO, and E-E-A-T compliant Kraviona blog post on "${topic}".`,
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: [
              `Create a Kraviona blog post on: "${topic}" (category: ${category}).`,
              "First call `get_blog_guidelines`, `list_blog_categories`, and `list_blog_posts`.",
              "Populate ALL SEO fields (title, slug, metaTitle, metaDescription, focusKeywords, keywords, semanticKeywords, primaryTopicCluster, supportingTopicClusters, canonicalUrl, featuredImage with altText, OG/Twitter fields, internal links & relatedPosts),",
              "ALL AEO fields (40–60 word quickAnswer, 3–6 faqSchema Q&As, 2+ question-led H2s, tableOfContents, lists/tables),",
              "ALL GEO fields (3–6 standalone keyTakeaways <=240 chars, 2+ authoritative sources, 2+ cited statistics, 900+ word deep HTML body),",
              "and E-E-A-T fields (reviewedBy, lastReviewedAt, contentSourceType).",
              "Run `audit_blog_post` to verify 90+/100 before saving via `create_blog_post`.",
            ].join("\n"),
          },
        },
      ],
    };
  });

  return server;
};
