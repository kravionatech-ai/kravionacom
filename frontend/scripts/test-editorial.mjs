import { test } from "node:test";
import assert from "node:assert/strict";
import { prepareArticleHtml, prepareArticle, legacyGuideLinks } from "../lib/articlePresentation.mjs";
import { googleConsent } from "../lib/consent.mjs";
import { publicProject } from "../lib/publicProject.mjs";
import { articleExcerpt } from "../lib/articleExcerpt.mjs";
import { classifyPublicRequest } from "../lib/requestProtection.js";

test("card previews omit partial dates and fragments", () => {
  assert.equal(articleExcerpt({ excerpt: "As of 9 December . Then movi" }), "");
  assert.equal(articleExcerpt({ excerpt: "A full sentence. Next frag" }), "A full sentence.");
  assert.equal(articleExcerpt({ excerpt: "Truncated", description: "Other text." }), "Other text.");
});

test("interview exercise fills empty markup and preserves subsequent edits", () => {
  const slug = "mern-stack-interview-questions-2026";
  assert.match(prepareArticle({ slug, content: "<p><br></p>" }).content, /displayName/);
  assert.equal(prepareArticle({ slug, content: "<p>New</p>" }).content, "<p>New</p>");
  assert.equal(prepareArticle({ slug: "other", content: "" }).content, "");
});

test("remove legacy sales footers without removing real tips", () => {
  const body = "<h2>Reader guide</h2><p>Example.</p>";
  for (const footer of [
    "\n\n---\n\n> ### 💡 Engineering & Implementation Note\n> See [automation](/services/ai-automation).\n",
    "\r\n> [!TIP]\r\n> **Need help?** Review [our audit](/services/technical-seo).\r\n",
  ]) assert.equal(prepareArticleHtml(body + footer), body);
  for (const content of [body + "\n> [!TIP]\n> Review your results.", "<code>**bold**</code>"]) {
    assert.equal(prepareArticleHtml(content), content);
  }
});

test("repair old URLs and preserve external and sponsored links", () => {
  for (const [source, target] of Object.entries(legacyGuideLinks)) {
    const href = '<a href="' + source + '" rel="noopener noreferrer nofollow">';
    assert.equal(prepareArticleHtml(href), '<a href="' + target + '" rel="noopener noreferrer">');
  }
  for (const link of ['<a href="https://other.test/a/b" rel="noopener noreferrer nofollow">', '<a href="/a/b" rel="sponsored nofollow">']) {
    assert.equal(prepareArticleHtml(link), link);
  }
  assert.equal(prepareArticle({slug:"ai-automation-agency-india",metaTitle:"Guide",ogTitle:"Old"}).ogTitle,"Guide");
  assert.equal(prepareArticle({slug:"another-article",metaTitle:"Guide",ogTitle:"Custom"}).ogTitle,"Custom");
});

test("advertising requires a separate affirmative choice", () => {
  for (const prefs of [{}, {functional:true,analytics:true}, {advertising:"false"}]) {
    for (const key of ["ad_storage","ad_user_data","ad_personalization"]) {
      assert.equal(googleConsent(prefs)[key], "denied");
    }
  }
  assert.equal(googleConsent({advertising:true}).ad_storage, "granted");
  assert.equal(googleConsent({advertising:true}).analytics_storage,"denied");
});

test("allow public reads for search and AdSense while retaining path checks", () => {
  for (const userAgent of ["Google-Display-Ads-Bot","Mediapartners-Google","OAI-SearchBot","Claude-SearchBot"]) {
    for (const method of ["GET","HEAD"]) {
      assert.equal(classifyPublicRequest({userAgent,method,pathname:"/blog"}), null);
      assert.equal(classifyPublicRequest({userAgent,method,pathname:"/.env"}).status,404);
    }
  }
  for (const userAgent of ["GenericBot","fake-OAI-SearchBot"]) {
    assert.equal(classifyPublicRequest({userAgent,pathname:"/blog"}).status,403);
  }
});

test("project route survives while unapproved fields stay private", () => {
  const slug = "alokworld-community-directory";
  const visible = publicProject({ slug, client: "Example", image: "private", projectUrl: "private" });
  assert.equal(visible.slug, slug);
  assert.equal(visible.client, undefined);
  assert.equal(visible.image, undefined);
  assert.equal(visible.projectUrl, undefined);
  assert.equal(publicProject(null), null);
});
