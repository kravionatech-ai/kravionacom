import { applyClaimReview, reviewBlocks, reviewedFaqs, reviewedTakeaways } from "./reviewedClaims.mjs";
import { reviewArticlePreview } from "./articlePreviews.mjs";
import { paragraphEdits } from "./articleParagraphs.mjs";
import { articleQuestions } from "./articleQuestions.mjs";
import { revisions } from "./articleRevisions.mjs";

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
  return String(html || "")
    .replace(importedPromo, "")
    .replace(
      /<img\b[^>]*\bsrc\s*=\s*(["'])\s*\1[^>]*>|<img\b(?![^>]*\bsrc\s*=)[^>]*>/gi,
      "",
    )
    .replace(
      /<img\b[^>]*\bsrc\s*=\s*(["'])[^"']*(?:127\.0\.0\.1|localhost|\[IMAGE-PLACEHOLDER|%5BIMAGE-PLACEHOLDER|FILL_BY_DEV|placehold\.co)[^"']*\1[^>]*>/gi,
      "",
    )
    .replace(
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

function replaceReviewedParagraphs(slug, html) {
  if (!html || !Object.hasOwn(paragraphEdits, slug)) return html;
  const { body, blocks } = reviewBlocks(html);
  let output = "";
  let cursor = 0;
  for (const { node, raw, start, end } of blocks) {
    if (node.name !== "p" || start < cursor) continue;
    const text = raw.replace(/^<p\b[^>]*>/i, "").trimStart();
    const edit = paragraphEdits[slug].find(([opening]) => text.startsWith(opening));
    if (!edit) continue;
    const replacement = edit[1].replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    output += body.slice(cursor, start) + raw.match(/^<p\b[^>]*>/i)[0] + replacement + "</p>";
    cursor = end;
  }
  return cursor ? output + body.slice(cursor) : html;
}

function mergeArticleQuestion(slug, faqs) {
  const question = Object.hasOwn(articleQuestions, slug) && articleQuestions[slug];
  if (!question) return faqs;
  const normalize = (value) => String(value ?? "").trim().replace(/\s+/g, " ").toLowerCase();
  const key = normalize(question.question);
  return [...faqs.filter((faq) => normalize(faq?.question) !== key), question];
}

export function prepareArticle(post) {
  if (!post) return post;
  const { slug } = post;
  const raw = post.content || "";
  const candidate = Object.hasOwn(revisions, slug) && revisions[slug];
  const revision = candidate && candidate.match.test(raw) ? candidate : null;
  const content = revision?.body ?? replaceReviewedParagraphs(slug, applyClaimReview(slug, raw));
  const article = {
    ...reviewArticlePreview(post),
    content: contextualBody(slug, prepareArticleHtml(content)),
  };
  if (revision) {
    article.title = article.metaTitle = article.ogTitle = article.twitterTitle = revision.title;
    article.excerpt = article.description = article.metaDescription =
      article.ogDescription = article.twitterDescription = revision.description;
    article.keyTakeaways = [];
  } else if (Array.isArray(post.keyTakeaways)) {
    article.keyTakeaways = reviewedTakeaways(slug, post.keyTakeaways);
  }
  const faqs = Array.isArray(post.faqSchema) && (!revision || revision.keepFaq)
    ? reviewedFaqs(slug, post.faqSchema)
    : [];
  if (revision || Array.isArray(post.faqSchema) || Object.hasOwn(articleQuestions, slug)) {
    article.faqSchema = mergeArticleQuestion(slug, faqs);
  }
  // These refreshed articles still carry social overrides for their old editions.
  if (["ai-automation-agency-india", "10-benefits-of-artificial-intelligence-essay",
    "benefits-of-artificial-intelligence-in-business"].includes(slug)) {
    article.ogTitle = article.twitterTitle = article.metaTitle;
    article.ogDescription = article.twitterDescription = article.metaDescription;
  }
  return article;
}

const readingNotes = {
  "ai-in-healthcare-guide-2026": '<p><strong>Scope.</strong> This guide covers software evaluation, not diagnosis or treatment. Ask who checks model errors and how patients can challenge decisions. See <a href="https://www.who.int/publications/i/item/9789240029200">WHO guidance on AI governance in health</a>.</p>',
  "best-ai-personal-finance-apps-2026": '<p><strong>Scope.</strong> This comparison concerns budgeting features. It does not recommend investments or financial products. Check fees and access permissions directly with the provider. See the <a href="https://www.rbi.org.in/financialeducation/">Reserve Bank of India financial education resources</a>.</p>',
  "tokenized-real-world-assets-blockchain-2026": '<p><strong>Scope.</strong> This article discusses settlement technology. The rights attached to an asset depend on its terms. For background, see the <a href="https://www.bis.org/publ/othp92.htm">BIS report on tokenisation and transactions</a>. It does not verify individual deals reported below.</p>',
  "what-is-web3-complete-guide-decentralized-internet": '<p>Start by tracing who can change a record and how a user checks its history. For business applications, compare the <a href="/web-3-development/web3-explained-what-it-is-how-it-works-india-2026">India implementation guide</a>.</p>',
  "web3-explained-what-it-is-how-it-works-india-2026": '<p>For an implementation decision, compare who operates the system, who resolves errors and how participants recover access. Start with the <a href="/ai-and-automation/what-is-web3-complete-guide-decentralized-internet">underlying Web3 concepts</a> if those roles are unfamiliar.</p>',
};

function contextualBody(slug, html) {
  const note = Object.hasOwn(readingNotes, slug) && readingNotes[slug];
  return note && !html.includes(note) ? note + html : html;
}
