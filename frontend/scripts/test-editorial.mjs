import { test } from "node:test";
import assert from "node:assert/strict";
import { prepareArticleHtml, prepareArticle, legacyGuideLinks } from "../lib/articlePresentation.mjs";
import { googleConsent, defaultGoogleConsentRules } from "../lib/consent.mjs";
import { publicProject } from "../lib/publicProject.mjs";
import { articleExcerpt } from "../lib/articleExcerpt.mjs";
import { classifyPublicRequest, resolveVerifiedBotFlag } from "../lib/requestProtection.js";
import { resolveRobotsTxt } from "../lib/robotsPolicy.mjs";
import { corrections } from "../lib/claimCorrections.mjs";
import { applyClaimReview } from "../lib/reviewedClaims.mjs";
import { reviewArticlePreview } from "../lib/articlePreviews.mjs";

test("reviewed figures carry inline references and block keys are unique per article", () => {
  assert.equal(Object.keys(corrections).length, 42);
  for (const [slug, rules] of Object.entries(corrections)) {
    assert.equal(new Map(rules).size, rules.length, slug);
    for (const [key, html] of rules) {
      assert.match(key, /^[a-f0-9]{64}$/);
      if (/\d[.,\d]*\s*(?:%|million|billion|crore|lakh)|₹\s*\d|\$\d/i.test(html.replace(/<[^>]+>/g, ""))) {
        assert.match(html, /href="https:\/\//, slug);
      }
    }
  }
});

test("corrections respect article identity, nested tables and subsequent CMS edits", () => {
  const slug = "web3-trends-2026-rwa-depin-ai-blockchain-india";
  const original = "<table><tr><th>Real Cost Impact</th></tr></table>";
  const edited = original.replace("Real Cost Impact", "Cost factors");
  const expected = original.replace("Real Cost Impact", "What to compare");
  assert.equal(applyClaimReview(slug, "<![CDATA[" + original + "]]>"), expected);
  assert.equal(applyClaimReview(slug, expected), expected);
  assert.equal(applyClaimReview(slug, edited), edited);
  assert.equal(applyClaimReview("another-article", original), original);
});

test("reviewed social metadata drops stale amounts without changing unrelated fields", () => {
  const post = { slug: "ai-agents-india-2026", twitterTitle: "Funding of $436M", title: "AI agents" };
  const result = reviewArticlePreview(post);
  assert.doesNotMatch(result.twitterTitle, /436/);
  assert.equal(result.title, post.title);
  assert.equal(post.twitterTitle, "Funding of $436M");
});

test("image descriptions drop stale figures while retaining the original asset", () => {
  const featuredImage = { altText: "Claim of $250 billion", url: "/photo.png" };
  const post = { slug: "nvidia-250-billion-ai-supremacy-race-2026", featuredImage };
  const reviewed = reviewArticlePreview(post);
  assert.equal(reviewed.featuredImage.altText, "NVIDIA and AI infrastructure");
  assert.equal(reviewed.featuredImage.url, featuredImage.url);
  assert.equal(featuredImage.altText, "Claim of $250 billion");
});

test("card and serialized excerpts normalize punctuation without inventing dates or words", () => {
  const post = { slug: "google-december-2026-core-update-an-ai-search-prep-plan",
    excerpt: "As of 9 December . Then movi" };
  assert.equal(articleExcerpt(post), "As of 9 December.");
  assert.equal(reviewArticlePreview(post).excerpt, "As of 9 December.");
  assert.equal(post.excerpt, "As of 9 December . Then movi");
  assert.equal(articleExcerpt({ excerpt: "<b>Alpha</b>&nbsp;, beta \n: 3.5 % ; ready ?" }),
    "Alpha, beta: 3.5 %; ready?");
  assert.equal(articleExcerpt({ excerpt: "Next.js 15.2 works ! More text." }), "Next.js 15.2 works!");
  assert.equal(articleExcerpt({ excerpt: "Truncated", description: "Other text." }), "Other text.");
  assert.equal(articleExcerpt({ excerpt: "Complete. Next frag" }), "Complete.");
});

test("blog, related and news cards truncate long leads only at word boundaries", () => {
  const excerpt = "Article previews ".repeat(20).trim() + ".";
  for (const limit of [110, 140, 220, 240, 260]) {
    const preview = articleExcerpt({ excerpt }, limit);
    assert.ok(preview.length <= limit);
    assert.ok(preview.endsWith("…"));
    assert.ok(excerpt.startsWith(preview.slice(0, -1) + " "));
  }
  assert.equal(articleExcerpt({ excerpt: "One two three." }, 8), "One two…");
  assert.equal(articleExcerpt({ excerpt: "One two three." }, 14), "One two three.");
  assert.equal(articleExcerpt({ excerpt: "One two thi..." }), "One two…");
  assert.equal(articleExcerpt({ excerpt: "One two thi…" }), "One two…");
  assert.equal(articleExcerpt({ excerpt: "Unbreakable." }, 5), "");
  assert.equal(articleExcerpt({ excerpt: "A title without punctuation" }), "A title without punctuation");
});

test("interview exercise fills empty markup and preserves subsequent edits", () => {
  const slug = "mern-stack-interview-questions-2026";
  assert.match(prepareArticle({ slug, content: "<p><br></p>" }).content, /Exercise: save a preference/);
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
  for (const userAgent of ["GenericBot", "fake-OAI-SearchBot"]) {
    // Public GET reads should not be 403'd solely by generic bot/crawler rules;
    // non-GET automation (e.g. POST) still returns 403 unless verified.
    assert.equal(classifyPublicRequest({ userAgent, method: "GET", pathname: "/blog" }), null);
    assert.equal(classifyPublicRequest({ userAgent, method: "POST", pathname: "/blog" }).status, 403);
    assert.equal(classifyPublicRequest({ userAgent, method: "GET", pathname: "/.env" }).status, 404);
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

test("reject foreign news robots.txt overrides and preserve valid overrides", () => {
  const defaultTxt = "User-agent: *\nAllow: /\n\nSitemap: https://www.kraviona.com/sitemap.xml";
  const polluted = "User-agent: *\nAllow: /\nAllow: /api/cover\n\nSitemap: https://news.kraviona.com/sitemap.xml";
  assert.equal(resolveRobotsTxt(polluted, defaultTxt), defaultTxt);

  const custom = "User-agent: *\nAllow: /\nDisallow: /private/";
  assert.match(resolveRobotsTxt(custom, defaultTxt), /Disallow: \/private\//);
  assert.match(resolveRobotsTxt(custom, defaultTxt), /Sitemap: https:\/\/www\.kraviona\.com\/sitemap\.xml/);
});

test("sanitize placeholder and data-SVG images and allow secondary Google/SEO crawlers", async () => {
  const { cleanImageUrl } = await import("../lib/utils/imageUrl.js");
  for (const bad of [
    "data:image/svg+xml;base64,PHN2Zz4=",
    "https://placehold.co/1200x630/1a1a2e/ffffff?text=Test",
    "http://127.0.0.1:3003/[IMAGE-PLACEHOLDER-2]",
    "FILL_BY_DEV",
  ]) {
    assert.equal(cleanImageUrl(bad), "/og-image.jpg");
  }
  assert.equal(
    prepareArticleHtml('<p>Hello</p><img src="http://127.0.0.1:3003/[IMAGE-PLACEHOLDER-2]" alt="x"><img position="1"><img src="" alt=""><p>World</p>'),
    "<p>Hello</p><p>World</p>",
  );
  for (const ua of ["Google-Read-Aloud", "Feedfetcher-Google", "Chrome-Lighthouse", "Storebot-Google", "Google-Safety"]) {
    assert.equal(classifyPublicRequest({ userAgent: ua, method: "GET", pathname: "/blog" }), null);
  }
  // Cloudflare verified-bot status allows verified crawlers without trusting UA text alone.
  // AhrefsBot and SemrushBot are approved for public SEO backlink/site audits, while unverified
  // MJ12bot/DotBot remain 403 unless verified by Cloudflare.
  assert.equal(classifyPublicRequest({ userAgent: "CustomBot", method: "GET", pathname: "/blog", verifiedBot: true }), null);
  for (const ua of ["AhrefsBot/7.0", "SemrushBot/7~bl"]) {
    assert.equal(classifyPublicRequest({ userAgent: ua, method: "GET", pathname: "/blog" }), null);
    assert.equal(classifyPublicRequest({ userAgent: ua, method: "GET", pathname: "/robots.txt" }), null);
  }
  for (const ua of ["MJ12bot/1.4", "DotBot/1.2"]) {
    assert.equal(classifyPublicRequest({ userAgent: ua, method: "GET", pathname: "/blog" }).status, 403);
    assert.equal(classifyPublicRequest({ userAgent: ua, method: "GET", pathname: "/blog", verifiedBot: true }), null);
  }
});

test("region-aware Consent Mode defaults deny in EEA/UK/CH and grant analytics elsewhere unless opted out", () => {
  const initialRules = defaultGoogleConsentRules({});
  assert.equal(initialRules.length, 2);
  assert.ok(Array.isArray(initialRules[0].region) && initialRules[0].region.includes("DE") && initialRules[0].region.includes("GB"));
  assert.equal(initialRules[0].consent.analytics_storage, "denied");
  assert.equal(initialRules[1].region, undefined);
  assert.equal(initialRules[1].consent.analytics_storage, "granted");
  assert.equal(initialRules[1].consent.ad_storage, "denied");

  const optedOutRules = defaultGoogleConsentRules({ analytics: false, functional: false, advertising: false });
  assert.equal(optedOutRules.length, 1);
  assert.equal(optedOutRules[0].consent.analytics_storage, "denied");
});

test("resolveVerifiedBotFlag blocks spoofed x-cf-verified-bot without edge trust and origin secret", () => {
  assert.equal(resolveVerifiedBotFlag({ verifiedBotHeader: "true", cfRay: "abc-SIN", trustCfHeader: false }), false);
  assert.equal(resolveVerifiedBotFlag({ verifiedBotHeader: "true", cfRay: "", trustCfHeader: true }), false);
  assert.equal(resolveVerifiedBotFlag({ verifiedBotHeader: "true", cfRay: "abc-SIN", trustCfHeader: true, expectedOriginSecret: "s1", originSecretHeader: "wrong" }), false);
  assert.equal(resolveVerifiedBotFlag({ verifiedBotHeader: "true", cfRay: "abc-SIN", trustCfHeader: true, expectedOriginSecret: "s1", originSecretHeader: "s1" }), true);
});
