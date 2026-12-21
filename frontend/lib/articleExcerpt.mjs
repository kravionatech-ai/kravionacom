// Use only supplied text. Strip a trailing CMS fragment when a complete
// sentence precedes it, including before passing previews to client cards.
const sentenceEnd = /(?:[!?।]+|(?<!\.)\.(?!\.))["'”’)\]]*(?=\s|$)/gu;

export function normalizeExcerpt(value, firstOnly = false) {
  const text = String(value ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/(?:&nbsp;|&#160;|&#xa0;|\s)+/gi, " ")
    .replace(/ +([.,!?:;।…])/gu, "$1")
    .trim();
  let end = 0;
  for (const match of text.matchAll(sentenceEnd)) {
    end = match.index + match[0].length;
    if (firstOnly) break;
  }
  return end ? text.slice(0, end) : text;
}

function atWordBoundary(text, limit) {
  // A trailing ellipsis may already follow a partial word from the CMS.
  const cut = text.search(/…|\.{3}/u);
  if (cut < 0 && text.length <= limit) return text;
  const prefix = text.slice(0, Math.min(limit, cut < 0 ? text.length : cut));
  const boundary = prefix.lastIndexOf(" ");
  if (boundary < 1) return "";
  return prefix.slice(0, boundary).replace(/[,;:]+$/, "") + "…";
}

export function articleExcerpt(post, limit = 260) {
  if (limit < 2) return "";
  for (const field of [post?.excerpt, post?.description, post?.metaDescription, post?.content]) {
    const text = normalizeExcerpt(field, true);
    if (!text || (!text.includes(" ") && !/[.!?।]$/u.test(text))) continue;
    const preview = atWordBoundary(text, limit);
    if (preview) return preview;
  }
  return "";
}
