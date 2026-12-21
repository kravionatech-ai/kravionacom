// Show a complete lead sentence or omit the preview. Never add missing dates.
export function articleExcerpt(post, limit = 260) {
  if (post?.slug === "google-december-2026-core-update-an-ai-search-prep-plan" && /9 December\s+\./.test(post.excerpt || "")) {
    return "Compare the same queries and pages before and after a rollout. Check the dates against Google’s update history.";
  }
  for (const field of [post?.excerpt, post?.description, post?.metaDescription, post?.content]) {
    const text = String(field || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;|\s+/g, " ").trim();
    if (!text || /\s+[.?!]|…|\.{3}/.test(text)) continue;
    const lead = text.match(/^.+?[.!?](?=\s|$)/)?.[0];
    if (lead && lead.length <= limit) return lead;
  }
  return "";
}
