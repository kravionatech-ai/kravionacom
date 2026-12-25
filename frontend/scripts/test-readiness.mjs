import test from "node:test";
import assert from "node:assert/strict";
import { repairArticleLinks } from "../lib/articleLinks.mjs";
import { buyerFaqs } from "../lib/buyerFaqs.js";
import { readFileSync } from "node:fs";

test("Article repair preserves fragments, unrelated hosts and unlinked examples", () => {
  const source = '<a href="/blog/10-benefits-of-artificial-intelligence-essay#examples">Essay</a>';
  const fixed = repairArticleLinks(source);
  assert.equal(fixed, source.replace("/blog/", "/ai-and-automation/"));
  assert.equal(repairArticleLinks(fixed), fixed);
  assert.equal(repairArticleLinks('<a href="https://www.richify.ai/in/best-ai-personal-finance-app">Source</a>').includes("href="), false);
  for (const html of ['<a href="https://example.org/blog/ai-chatbots-guide">Example</a>', '<code>/blog/ai-chatbots-guide</code>']) {
    assert.equal(repairArticleLinks(html), html);
  }
  assert.equal(repairArticleLinks('<a href="https://tracxn.com/d/explore/agentic-ai-startups-in-india/">Tracxn</a>').includes("href="), false);
  assert.equal(
    repairArticleLinks('<a href="https://kraviona.site/ai-agents-2026-autonomous-ai-replacing-traditional-automation">Agents</a>'),
    '<a href="/ai-news/ai-agents-2026-autonomous-ai-replacing-traditional-automation">Agents</a>',
  );
  assert.equal(
    repairArticleLinks('<a href="https://kraviona.com/services">Services</a>'),
    '<a href="https://www.kraviona.com/services">Services</a>',
  );
});

test("Buyer answers are distinct and answer-first", () => {
  assert.equal(new Set(buyerFaqs.map(f => f.question)).size, buyerFaqs.length);
  for (const faq of buyerFaqs) {
    const words = faq.answer.split(/\s+/).length;
    assert.ok(words >= 40 && words <= 60, faq.question);
  }
});

test("Every local service and hub has a scope guide", () => {
  const read = file => readFileSync(new URL(file, import.meta.url), "utf8");
  const services = read("../app/(public)/services/serviceData.js").split("export const SERVICE_PAGES =")[1];
  const guide = read("../components/Services/ScopeGuide.jsx");
  const slugs = Array.from(services.matchAll(/^  "([a-z-]+)": \{/gm), m => m[1]);
  assert.ok(slugs.length > 0);
  for (const slug of slugs) assert.ok(guide.includes('"' + slug + '": {'), slug);
});
