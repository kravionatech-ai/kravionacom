import { applyClaimReview, reviewedFaqs, reviewedTakeaways } from "./reviewedClaims.mjs";
import { reviewArticlePreview } from "./articlePreviews.mjs";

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

export function prepareArticle(post) {
  if (!post) return post;
  const content = applyClaimReview(post.slug, post.content || "");
  const article = {
    ...reviewArticlePreview(post),
    content: contextualBody(post.slug, prepareArticleHtml(content)),
  };
  if (Array.isArray(post.faqSchema)) article.faqSchema = reviewedFaqs(post.slug, post.faqSchema);
  if (Array.isArray(post.keyTakeaways)) article.keyTakeaways = reviewedTakeaways(post.slug, post.keyTakeaways);
  // These refreshed articles still carry social overrides for their old editions.
  if (["ai-automation-agency-india", "10-benefits-of-artificial-intelligence-essay",
    "benefits-of-artificial-intelligence-in-business"].includes(article.slug)) {
    article.ogTitle = article.twitterTitle = article.metaTitle;
    article.ogDescription = article.twitterDescription = article.metaDescription;
  }
  return article;
}

// Only supply the exercise for the empty import. A populated CMS body wins.
const interviewExercise = `
<h2>How would you prevent a profile edit from changing permissions?</h2>
<p>Imagine a portal where a member can edit a display name while an administrator controls access. Trace the change through React, Express, Node.js and MongoDB. The test is whether a legitimate edit succeeds while the account owner and permissions stay unchanged.</p>
<h3>What belongs in React state?</h3>
<p>Keep the saved name separate from the draft. Let the form own the draft and display a pending state during submission. If the request fails, preserve the input for correction. Update the profile header only when the server returns the saved value.</p>
<h3>What should Express accept?</h3>
<p>Identify the member from the authenticated session. Accept a nonempty string for the display name and reject unexpected fields. A hidden input is still client input. Do not pass the entire request body to the database.</p>
<h3>How would you store the change?</h3>
<pre><code>const result = await members.updateOne(
  { _id: session.memberId },
  { $set: { displayName: validatedName } }
);</code></pre>
<p>Assume the session is authenticated and the value already validated. If no record matches, handle the missing member explicitly. If a record matches but the value is unchanged, a repeated save may have succeeded. Ask the candidate to explain how the response distinguishes these outcomes.</p>
<h3>What would you test?</h3>
<ul><li>Save a valid name and reload the page. The persisted value should appear.</li><li>Send a role alongside the name. The request should fail without changing either field.</li><li>Simulate a lost response and retry the same edit. Verify the final record and the visible form state.</li></ul>
<p>Compare the example with <a href="https://react.dev/learn/sharing-state-between-components">React’s state ownership guide</a> and the <a href="https://www.mongodb.com/docs/manual/reference/operator/update/set/">MongoDB field update reference</a>.</p>`;

const readingNotes = {
  "ai-in-healthcare-guide-2026": '<p><strong>Scope.</strong> This guide covers software evaluation, not diagnosis or treatment. Ask who checks model errors and how patients can challenge decisions. See <a href="https://www.who.int/publications/i/item/9789240029200">WHO guidance on AI governance in health</a>.</p>',
  "best-ai-personal-finance-apps-2026": '<p><strong>Scope.</strong> This comparison concerns budgeting features. It does not recommend investments or financial products. Check fees and access permissions directly with the provider. See the <a href="https://www.rbi.org.in/financialeducation/">Reserve Bank of India financial education resources</a>.</p>',
  "tokenized-real-world-assets-blockchain-2026": '<p><strong>Scope.</strong> This article discusses settlement technology. The rights attached to an asset depend on its terms. For background, see the <a href="https://www.bis.org/publ/othp92.htm">BIS report on tokenisation and transactions</a>. It does not verify individual deals reported below.</p>',
  "what-is-web3-complete-guide-decentralized-internet": '<p>Start by tracing who can change a record and how a user checks its history. For business applications, compare the <a href="/web-3-development/web3-explained-what-it-is-how-it-works-india-2026">India implementation guide</a>.</p>',
  "web3-explained-what-it-is-how-it-works-india-2026": '<p>For an implementation decision, compare who operates the system, who resolves errors and how participants recover access. Start with the <a href="/ai-and-automation/what-is-web3-complete-guide-decentralized-internet">underlying Web3 concepts</a> if those roles are unfamiliar.</p>',
};

function contextualBody(slug, html) {
  if (slug === "mern-stack-interview-questions-2026" && !html.replace(/<\/?p>|<br\s*\/?>|&nbsp;|\s/gi, "")) return interviewExercise;
  const note = Object.hasOwn(readingNotes, slug) && readingNotes[slug];
  return note && !html.includes(note) ? note + html : html;
}
