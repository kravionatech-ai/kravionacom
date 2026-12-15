import { BLOG_MCP_TOOLS } from "../src/tools.js";
import { PROMPTS, RESOURCES } from "../src/server.js";

console.log(`Tools (${BLOG_MCP_TOOLS.length}):`);
for (const tool of BLOG_MCP_TOOLS) {
  console.log(`  - ${tool.name}: ${tool.description}`);
}

console.log(`\nResources (${RESOURCES.length}):`);
for (const res of RESOURCES) {
  console.log(`  - ${res.uri}: ${res.name}`);
}

console.log(`\nPrompts (${PROMPTS.length}):`);
for (const prompt of PROMPTS) {
  console.log(`  - ${prompt.name}: ${prompt.description}`);
}
