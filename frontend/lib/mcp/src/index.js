import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createBlogMcpServer } from "./server.js";
import { createEmailMcpServer } from "./email-server.js";



async function startStdio() {
  const scope = String(process.env.MCP_SCOPE || "blog").trim().toLowerCase();
  const server = scope === "email" ? createEmailMcpServer() : createBlogMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

await startStdio();
