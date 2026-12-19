export function generateSlug(str = "") {
  return String(str)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function stripHtml(html = "") {
  return String(html)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

const escapeHtml = (str = "") =>
  String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

function formatInlineMarkdown(text = "") {
  let out = escapeHtml(text);
  // Inline code first so markers inside backticks are preserved literally
  const codeTokens = [];
  out = out.replace(/`([^`]+)`/g, (_, code) => {
    const idx = codeTokens.length;
    codeTokens.push(`<code>${code}</code>`);
    return `@@CODE_TOKEN_${idx}@@`;
  });

  // Images ![alt](url)
  out = out.replace(/!\[([^\]]*)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/g, '<img src="$2" alt="$1" />');
  // Links [label](url)
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+|mailto:[^\s)]+)\)/g, '<a href="$2">$1</a>');
  // Bold + Italic
  out = out.replace(/\*\*\*([^*]+)\*\*\*/g, "<strong><em>$1</em></strong>");
  // Bold
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  // Strikethrough
  out = out.replace(/~~([^~]+)~~/g, "<s>$1</s>");
  // Italic
  out = out.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");
  out = out.replace(/(^|[^_])_([^_\n]+)_(?!_)/g, "$1<em>$2</em>");

  out = out.replace(/@@CODE_TOKEN_(\d+)@@/g, (_, i) => codeTokens[Number(i)] || "");
  return out;
}

export function looksLikeMarkdown(text = "") {
  const value = String(text || "").trim();
  if (!value) return false;
  const patterns = [
    /^#{1,6}\s+.+/m,
    /^\s*[-*+]\s+.+/m,
    /^\s*\d+[.)]\s+.+/m,
    /^```/m,
    /^>\s+.+/m,
    /\*\*[^*\n]+\*\*/,
    /\[[^\]]+\]\((?:https?:\/\/|\/)[^)]+\)/,
    /^\s*\|?.+\|.+\|\s*$/m,
    /^\s*\|?[\s:-]+\|[\s|:-]*$/m,
  ];
  return patterns.some((re) => re.test(value));
}

export function looksLikeHtml(text = "") {
  const value = String(text || "").trim();
  return /<\/?(p|h[1-6]|ul|ol|li|div|blockquote|pre|table|thead|tbody|tr|th|td)\b[^>]*>/i.test(value);
}

export function looksLikeTsvTable(text = "") {
  const lines = String(text || "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);
  if (lines.length < 2) return false;
  const tabCounts = lines.map((l) => (l.match(/\t/g) || []).length);
  const firstCount = tabCounts[0];
  return firstCount >= 1 && tabCounts.every((c) => c === firstCount);
}

export function tsvToHtmlTable(text = "") {
  const lines = String(text || "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);
  if (lines.length < 2) return `<p>${escapeHtml(text)}</p>`;

  const parseRow = (line) => line.split("\t").map((cell) => escapeHtml(cell.trim()));
  const headers = parseRow(lines[0]);
  const rows = lines.slice(1).map(parseRow);
  const thead = `<thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead>`;
  const tbody = `<tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody>`;
  return `<table>${thead}${tbody}</table>`;
}

export function markdownToHtml(markdown = "") {
  const lines = String(markdown || "").replace(/\r\n?/g, "\n").split("\n");
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith("```")) {
      const codeLines = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      blocks.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push("<hr />");
      i += 1;
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = Math.min(4, headingMatch[1].length);
      blocks.push(`<h${level}>${formatInlineMarkdown(headingMatch[2].trim())}</h${level}>`);
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith(">")) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push(`<blockquote><p>${formatInlineMarkdown(quoteLines.join(" "))}</p></blockquote>`);
      continue;
    }

    // Markdown table (supports leading pipe or header|header + separator line)
    if (
      trimmed.includes("|") &&
      i + 1 < lines.length &&
      /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])
    ) {
      const parseCells = (row) =>
        row
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((cell) => cell.trim());

      const headers = parseCells(lines[i]);
      i += 2; // skip header + separator
      const rows = [];
      while (i < lines.length && lines[i].trim().includes("|") && !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim())) {
        rows.push(parseCells(lines[i]));
        i += 1;
      }
      const thead = `<thead><tr>${headers.map((h) => `<th>${formatInlineMarkdown(h)}</th>`).join("")}</tr></thead>`;
      const tbody = rows.length
        ? `<tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${formatInlineMarkdown(c)}</td>`).join("")}</tr>`).join("")}</tbody>`
        : "";
      blocks.push(`<table>${thead}${tbody}</table>`);
      continue;
    }

    // Unordered list
    if (/^\s*[-*+]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(`<li>${formatInlineMarkdown(lines[i].replace(/^\s*[-*+]\s+/, ""))}</li>`);
        i += 1;
      }
      blocks.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        items.push(`<li>${formatInlineMarkdown(lines[i].replace(/^\s*\d+[.)]\s+/, ""))}</li>`);
        i += 1;
      }
      blocks.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    // Paragraph (collect consecutive non-special lines)
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith("```") &&
      !lines[i].trim().startsWith(">") &&
      !/^(#{1,4})\s+/.test(lines[i].trim()) &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+[.)]\s+/.test(lines[i]) &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim()) &&
      !(lines[i].includes("|") && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1]))
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    if (paraLines.length) {
      blocks.push(`<p>${formatInlineMarkdown(paraLines.join(" "))}</p>`);
    }
  }

  return blocks.join("\n");
}

export function sanitizePastedHtml(html = "") {
  if (typeof window === "undefined" || !html) return html;
  try {
    const parser = new window.DOMParser();
    const doc = parser.parseFromString(html, "text/html");

    // Remove noise tags from Word / Google Docs / browsers
    doc.querySelectorAll("script, style, meta, link, title, xml, colgroup, col, o\\:p").forEach((el) => el.remove());

    // Unwrap <font> and empty Google Docs wrapper <b> / <span> tags with no semantic meaning
    doc.querySelectorAll("b[id^='docs-internal-guid']").forEach((el) => {
      const parent = el.parentNode;
      while (el.firstChild) parent.insertBefore(el.firstChild, el);
      el.remove();
    });

    const allowedAttrs = {
      A: ["href", "target", "rel"],
      IMG: ["src", "alt", "title", "width", "height"],
      TD: ["colspan", "rowspan"],
      TH: ["colspan", "rowspan"],
    };

    doc.body.querySelectorAll("*").forEach((el) => {
      const allowed = allowedAttrs[el.tagName] || [];
      [...el.attributes].forEach((attr) => {
        if (!allowed.includes(attr.name.toLowerCase())) {
          el.removeAttribute(attr.name);
        }
      });

      if (el.tagName === "SPAN" || el.tagName === "FONT") {
        const parent = el.parentNode;
        if (parent) {
          while (el.firstChild) parent.insertBefore(el.firstChild, el);
          el.remove();
        }
      }
    });

    return doc.body.innerHTML.trim();
  } catch {
    return html;
  }
}

export function extractTableOfContents(html = "") {
  const headings = [];
  const regex = /<h([23])[^>]*>([\s\S]*?)<\/h\1>/gi;
  let match;
  while ((match = regex.exec(String(html || ""))) !== null) {
    const level = Number(match[1]);
    const heading = stripHtml(match[2]);
    if (heading) {
      headings.push({
        heading,
        anchor: generateSlug(heading),
        level,
      });
    }
  }
  return headings;
}

export function parseSmartPaste(rawText = "") {
  const normalized = String(rawText || "").replace(/\r\n?/g, "\n").trim();
  if (!normalized) return null;

  const result = {
    title: "",
    slug: "",
    excerpt: "",
    quickAnswer: "",
    keyTakeaways: [],
    faqSchema: [],
    metaTitle: "",
    metaDescription: "",
    focusKeywords: [],
    tags: [],
    contentHtml: "",
  };

  let working = normalized;

  // 1. Optional YAML frontmatter block
  const frontmatterMatch = working.match(/^---\n([\s\S]*?)\n---\n?/);
  if (frontmatterMatch) {
    const fm = frontmatterMatch[1];
    working = working.slice(frontmatterMatch[0].length).trim();
    fm.split("\n").forEach((line) => {
      const m = line.match(/^([a-zA-Z0-9_-]+)\s*:\s*(.+)$/);
      if (!m) return;
      const key = m[1].toLowerCase();
      const val = m[2].trim().replace(/^["']|["']$/g, "");
      if (key === "title") result.title = val;
      if (key === "slug") result.slug = generateSlug(val);
      if (key === "excerpt" || key === "summary" || key === "description") result.excerpt = val;
      if (key === "metatitle" || key === "meta_title") result.metaTitle = val;
      if (key === "metadescription" || key === "meta_description") result.metaDescription = val;
      if (key === "quickanswer" || key === "quick_answer") result.quickAnswer = val;
      if (key === "keywords" || key === "focuskeywords" || key === "focus_keywords") {
        result.focusKeywords = val.split(",").map((k) => k.trim().toLowerCase()).filter(Boolean);
      }
      if (key === "tags") {
        result.tags = val.split(",").map((k) => k.trim().toLowerCase()).filter(Boolean);
      }
    });
  }

  // 2. Inline labeled metadata lines at top of pasted text (e.g., "Title: ...", "Meta Title: ...", "Quick Answer: ...")
  const lines = working.split("\n");
  const bodyLines = [];
  let mode = "body"; // "body" | "takeaways" | "faq"
  let currentFaq = null;

  const pushFaq = () => {
    if (currentFaq?.question && currentFaq?.answer) {
      result.faqSchema.push({
        question: currentFaq.question.trim(),
        answer: currentFaq.answer.trim(),
      });
    }
    currentFaq = null;
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.trim();

    // Detect section switches
    if (/^(?:#{1,3}\s*)?(?:key takeaways|takeaways|highlights)\s*:?$/i.test(trimmed)) {
      pushFaq();
      mode = "takeaways";
      continue;
    }

    if (/^(?:#{1,3}\s*)?(?:faq|faqs|frequently asked questions)\s*:?$/i.test(trimmed)) {
      pushFaq();
      mode = "faq";
      continue;
    }

    // Any other markdown heading ends takeaways/faq capture (except FAQ sub-questions ### ...)
    if (mode === "takeaways" && /^#{1,3}\s+/.test(trimmed)) {
      mode = "body";
    }

    if (mode === "takeaways") {
      if (!trimmed) {
        if (result.keyTakeaways.length > 0) mode = "body";
        continue;
      }
      const bullet = trimmed.replace(/^[-*+•]\s+|^\d+[.)]\s+/, "").trim();
      if (bullet) result.keyTakeaways.push(bullet.replace(/\*\*/g, "").slice(0, 240));
      continue;
    }

    if (mode === "faq") {
      if (!trimmed) continue;
      // If a non-question H2 starts (not ending in ?), return to body
      if (/^##\s+/.test(trimmed) && !trimmed.endsWith("?")) {
        pushFaq();
        mode = "body";
        bodyLines.push(line);
        continue;
      }

      const qMatch =
        trimmed.match(/^(?:Q\d*|Question)\s*:\s*(.+)$/i) ||
        trimmed.match(/^#{2,4}\s+(.+\?)\s*$/) ||
        trimmed.match(/^\*\*(?:Q\d*\s*:\s*)?(.+\?)\*\*$/);

      if (qMatch) {
        pushFaq();
        currentFaq = { question: qMatch[1].replace(/\*\*/g, "").trim(), answer: "" };
        continue;
      }

      const aMatch = trimmed.match(/^(?:A\d*|Answer)\s*:\s*(.+)$/i);
      if (aMatch && currentFaq) {
        currentFaq.answer = currentFaq.answer
          ? `${currentFaq.answer} ${aMatch[1].trim()}`
          : aMatch[1].trim();
        continue;
      }

      if (currentFaq) {
        currentFaq.answer = currentFaq.answer
          ? `${currentFaq.answer} ${trimmed.replace(/\*\*/g, "")}`
          : trimmed.replace(/\*\*/g, "");
      }
      continue;
    }

    // Check top-level labeled metadata lines
    const labelMatch = trimmed.match(
      /^(Title|Slug|Meta Title|SEO Title|Meta Description|SEO Description|Excerpt|Summary|Quick Answer|Direct Answer|Focus Keywords|Keywords|Tags)\s*:\s*(.+)$/i,
    );
    if (labelMatch) {
      const label = labelMatch[1].toLowerCase();
      const val = labelMatch[2].trim();
      if (label === "title" && !result.title) {
        result.title = val;
        continue;
      }
      if (label === "slug" && !result.slug) {
        result.slug = generateSlug(val);
        continue;
      }
      if ((label === "meta title" || label === "seo title") && !result.metaTitle) {
        result.metaTitle = val;
        continue;
      }
      if ((label === "meta description" || label === "seo description") && !result.metaDescription) {
        result.metaDescription = val;
        continue;
      }
      if ((label === "excerpt" || label === "summary") && !result.excerpt) {
        result.excerpt = val;
        continue;
      }
      if ((label === "quick answer" || label === "direct answer") && !result.quickAnswer) {
        result.quickAnswer = val;
        continue;
      }
      if (label === "focus keywords" || label === "keywords") {
        result.focusKeywords = val.split(",").map((k) => k.trim().toLowerCase()).filter(Boolean);
        continue;
      }
      if (label === "tags") {
        result.tags = val.split(",").map((k) => k.trim().toLowerCase()).filter(Boolean);
        continue;
      }
    }

    // Extract first H1 as title if title wasn't found yet
    if (!result.title && /^#\s+(.+)$/.test(trimmed)) {
      result.title = trimmed.replace(/^#\s+/, "").replace(/\*\*/g, "").trim();
      continue;
    }

    bodyLines.push(line);
  }
  pushFaq();

  const bodyText = bodyLines.join("\n").trim();
  const isHtmlInput = /<\/?(p|h[1-6]|ul|ol|li|div|blockquote|pre|table)\b/i.test(bodyText);
  result.contentHtml = isHtmlInput
    ? sanitizePastedHtml(bodyText)
    : markdownToHtml(bodyText || normalized);

  if (!result.slug && result.title) {
    result.slug = generateSlug(result.title);
  }

  const plainBody = stripHtml(result.contentHtml);
  const sentences = plainBody
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20);

  if (!result.excerpt && plainBody) {
    result.excerpt = plainBody.slice(0, 195).trim();
  }
  if (!result.quickAnswer && sentences.length > 0) {
    result.quickAnswer = sentences.slice(0, 2).join(" ").slice(0, 280);
  }
  if (!result.metaTitle && result.title) {
    result.metaTitle = result.title.slice(0, 60);
  }
  if (!result.metaDescription && result.excerpt) {
    result.metaDescription = result.excerpt.slice(0, 160);
  }

  return result;
}

export function computeSeoGeoAeoScore(data) {
  const title = (data.title || "").trim();
  const slug = (data.slug || "").trim();
  const excerpt = (data.excerpt || "").trim();
  const quickAnswer = (data.quickAnswer || "").trim();
  const metaTitle = (data.metaTitle || title).trim();
  const metaDesc = (data.metaDescription || excerpt).trim();
  const content = data.content || "";
  const plainText = stripHtml(content);
  const wordCount = plainText ? plainText.split(/\s+/).filter(Boolean).length : 0;
  const h2Count = (content.match(/<h2\b/gi) || []).length;
  const takeawaysCount = (data.keyTakeaways || []).filter((t) => String(t).trim()).length;
  const faqCount = (data.faqSchema || []).filter((f) => f?.question?.trim() && f?.answer?.trim()).length;
  const keywordsCount = (data.focusKeywords || []).length + (data.keywords || []).length;
  const hasFeaturedImage = Boolean(data.featuredImage?.url?.trim());
  const hasAltText = Boolean(data.featuredImage?.altText?.trim() || data.focusKeywords?.[0]);
  const hasInternalLink = content.includes("/services/") || content.includes("kraviona.com");

  const checks = [
    { id: "title", label: "Title (10+ chars) & clean slug", ok: title.length >= 10 && /^[a-z0-9-]+$/.test(slug), points: 12, pillar: "SEO" },
    { id: "meta", label: "Meta title & description ready", ok: metaTitle.length >= 20 && metaTitle.length <= 75 && metaDesc.length >= 70 && metaDesc.length <= 200, points: 12, pillar: "SEO" },
    { id: "keywords", label: "Focus keyword(s) added", ok: keywordsCount >= 1, points: 10, pillar: "SEO" },
    { id: "image", label: "Featured image + Alt text", ok: hasFeaturedImage && hasAltText, points: 10, pillar: "SEO" },
    { id: "headings", label: "Clear H2 section headings (2+)", ok: h2Count >= 2, points: 12, pillar: "AEO" },
    { id: "quickAnswer", label: "Quick Answer box (AEO)", ok: quickAnswer.length >= 30, points: 14, pillar: "AEO" },
    { id: "faq", label: "FAQ Schema items (2+)", ok: faqCount >= 2, points: 12, pillar: "AEO" },
    { id: "takeaways", label: "Key Takeaways bullets (3+)", ok: takeawaysCount >= 3, points: 10, pillar: "GEO" },
    { id: "depth", label: "Content depth (300+ words) & links", ok: wordCount >= 300 && hasInternalLink, points: 8, pillar: "GEO" },
  ];

  // Partial credit for depth if 300+ words even without internal link
  let score = 0;
  for (const c of checks) {
    if (c.ok) {
      score += c.points;
    } else if (c.id === "depth" && wordCount >= 300) {
      score += 4;
    } else if (c.id === "headings" && h2Count === 1) {
      score += 6;
    } else if (c.id === "faq" && faqCount === 1) {
      score += 6;
    } else if (c.id === "takeaways" && takeawaysCount >= 1) {
      score += 5;
    }
  }

  return {
    score: Math.min(100, score),
    wordCount,
    checks,
  };
}

export function autoFillSeoAeoFields(data, categoryPrefix = "blog") {
  const plainText = stripHtml(data.content || "");
  const sentences = plainText
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20);

  const next = { ...data };

  if (!next.slug && next.title) {
    next.slug = generateSlug(next.title);
  }

  if (!next.excerpt.trim() && plainText) {
    next.excerpt = plainText.slice(0, 195).trim();
  }

  if (!next.quickAnswer.trim() && sentences.length > 0) {
    next.quickAnswer = sentences.slice(0, 2).join(" ").slice(0, 280);
  }

  if (!next.metaTitle.trim() && next.title.trim()) {
    next.metaTitle = next.title.trim().slice(0, 60);
  }

  if (!next.metaDescription.trim()) {
    const source = next.excerpt.trim() || plainText;
    if (source) next.metaDescription = source.slice(0, 160);
  }

  if (!next.canonicalUrl.trim() && next.slug.trim()) {
    next.canonicalUrl = `https://www.kraviona.com/${categoryPrefix || "blog"}/${next.slug.trim()}`;
  }

  if (!next.primaryTopicCluster.trim()) {
    next.primaryTopicCluster = generateSlug(next.category || "") || "technology";
  }

  if ((!next.keyTakeaways || next.keyTakeaways.filter(Boolean).length === 0) && data.content) {
    const toc = extractTableOfContents(data.content);
    if (toc.length > 0) {
      next.keyTakeaways = toc.slice(0, 4).map((t) => t.heading.slice(0, 200));
    } else if (sentences.length >= 2) {
      next.keyTakeaways = sentences.slice(0, 3).map((s) => s.slice(0, 200));
    }
  }

  if ((!next.focusKeywords || next.focusKeywords.length === 0) && next.title.trim()) {
    const stopWords = new Set([
      "with", "from", "that", "this", "your", "what", "when", "where", "which",
      "about", "into", "guide", "best", "complete", "2025", "2026", "how", "why",
    ]);
    const words = next.title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .split(/\s+/)
      .filter((w) => w.length > 3 && !stopWords.has(w));
    if (words.length >= 2) {
      next.focusKeywords = [words.slice(0, 3).join(" ")];
    } else if (words.length === 1) {
      next.focusKeywords = [words[0]];
    }
  }

  if (next.featuredImage?.url && !next.featuredImage?.altText) {
    next.featuredImage = {
      ...next.featuredImage,
      altText: (next.focusKeywords?.[0] || next.title || "Article featured image").trim(),
    };
  }

  return next;
}
