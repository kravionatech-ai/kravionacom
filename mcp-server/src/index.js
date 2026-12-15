import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { config } from "./config.js";
import { createHttpApp } from "./http-app.js";
import { createBlogMcpServer } from "./server.js";
import { createEmailMcpServer } from "./email-server.js";

const app = createHttpApp();

async function startStdio() {
  const scope = String(process.env.MCP_SCOPE || "blog").trim().toLowerCase();
  const server = scope === "email" ? createEmailMcpServer() : createBlogMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

async function startHttp() {
  app.listen(config.port, () => {
    console.error(
      `[kraviona-blog-mcp] Streamable HTTP listening on http://localhost:${config.port}/mcp`,
    );
  });
}

if (!process.env.VERCEL) {
  if (config.transport === "streamable-http" || config.transport === "http") {
    startHttp().catch((err) => {
      console.error("[kraviona-blog-mcp] HTTP startup error:", err);
      process.exit(1);
    });
  } else {
    startStdio().catch((err) => {
      console.error("[kraviona-blog-mcp] Stdio startup error:", err);
      process.exit(1);
    });
  }
}

export default app;
