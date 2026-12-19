// Older imports appended plain Markdown sales copy after the HTML body.
// Only drop the known trailing lines, preserving real tips and code samples.
const importedPromo = /\r?\n+(?:---\s*\r?\n)?>(?: \[!(?:TIP|NOTE)\]| ### 💡 Engineering & Implementation Note)\r?\n> [^<\r\n]*\]\(\/services\/[a-z0-9-]+\)[^<\r\n]*\s*$/i;

export const legacyGuideLinks = {
  "/blog/what-is-technical-seo-the-complete-guide-to-building-a-search-ready-website-in-2026":
    "/technical-seo/what-is-technical-seo-2026",
  "/blog/ai-driven-seo-how-machine-learning-is-redefining-organic-search-in-2026":
    "/technical-seo/how-to-optimize-your-website-for-ai-search-engines-and-answer-engines-in-2026",
};

export function prepareArticleHtml(html = "") {
  return String(html || "").replace(importedPromo, "").replace(
    /<a\b[^>]*>/gi,
    (tag) => {
      const path = tag.match(/\shref=["'](?:https:\/\/(?:www\.)?kraviona\.com)?(\/[a-z0-9-]+\/[a-z0-9-]+)["']/i)?.[1];
      if (!path) return tag;
      const fixed = legacyGuideLinks[path] ? tag.replace(path, legacyGuideLinks[path]) : tag;
      // The editor applies its default external-link settings to editorial links too.
      return fixed.replace(/\srel="noopener noreferrer nofollow"/i, ' rel="noopener noreferrer"');
    },
  );
}

export function prepareArticle(post) {
  if (!post) return post;
  const article = { ...post, content: prepareArticleHtml(post.content) };
  // These refreshed articles still carry social overrides for their old editions.
  if (["ai-automation-agency-india", "10-benefits-of-artificial-intelligence-essay",
    "benefits-of-artificial-intelligence-in-business"].includes(article.slug)) {
    article.ogTitle = article.twitterTitle = article.metaTitle;
    article.ogDescription = article.twitterDescription = article.metaDescription;
  }
  return article;
}
