import test from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

for (const [scope, count, name] of [
  ["blog", 8, "list_blog_posts"],
  ["email", 11, "list_email_messages"],
]) {
  test("optional local MCP CLI lists " + scope + " tools", async (t) => {
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: ["frontend/lib/mcp/src/index.js"],
      env: { MCP_SCOPE: scope, KRAVIONA_API_URL: "http://127.0.0.1:1/api/v1" },
    });
    const client = new Client({ name: "local-smoke", version: "1.0" });
    t.after(() => client.close());
    await client.connect(transport);
    const { tools } = await client.listTools();
    assert.equal(tools.length, count);
    assert.ok(tools.some(tool => tool.name === name));
    assert.ok(tools.every(tool => tool.inputSchema.type === "object"));
  });
}
