import assert from "node:assert/strict";
import { BLOG_POST_FIELD_GUIDE, BLOG_GUIDELINES_MARKDOWN } from "../src/guidelines.js";
import { blogPostFieldsProperties, createBlogPostInputSchema, updateBlogPostInputSchema } from "../src/schema.js";
import { BLOG_MCP_TOOLS } from "../src/tools.js";

const names = BLOG_MCP_TOOLS.map((t) => t.name);
assert.equal(new Set(names).size, names.length, "Duplicate MCP tool names detected");

const disallowedPrefixes = ["user", "lead", "message", "service", "project", "career", "email", "redirect", "news"];
for (const toolName of names) {
  for (const prefix of disallowedPrefixes) {
    assert.ok(
      !toolName.includes(prefix),
      `Unexpected non-blog tool "${toolName}" matched "${prefix}"`,
    );
  }
}

assert.ok(BLOG_GUIDELINES_MARKDOWN.includes("SEO"), "Guidelines must include SEO");
assert.ok(BLOG_GUIDELINES_MARKDOWN.includes("AEO"), "Guidelines must include AEO");
assert.ok(BLOG_GUIDELINES_MARKDOWN.includes("GEO"), "Guidelines must include GEO");
assert.ok(BLOG_GUIDELINES_MARKDOWN.includes("E-E-A-T"), "Guidelines must include E-E-A-T");

// Ensure every field documented in BLOG_POST_FIELD_GUIDE exists in blogPostFieldsProperties
for (const entry of BLOG_POST_FIELD_GUIDE) {
  assert.ok(
    Object.prototype.hasOwnProperty.call(blogPostFieldsProperties, entry.field),
    `Field "${entry.field}" from guideline is missing in blogPostFieldsProperties`,
  );
}

// Ensure create & update schemas both expose all documented fields
for (const key of Object.keys(blogPostFieldsProperties)) {
  assert.ok(createBlogPostInputSchema.properties[key], `Missing "${key}" in create schema`);
  assert.ok(updateBlogPostInputSchema.properties[key], `Missing "${key}" in update schema`);
}

console.log(
  `Check passed: ${BLOG_MCP_TOOLS.length} blog-only tools, ${BLOG_POST_FIELD_GUIDE.length} SEO/AEO/GEO/E-E-A-T fields verified.`,
);
