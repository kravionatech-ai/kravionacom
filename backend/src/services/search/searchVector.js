/**
 * searchVector.js
 * Query normalization, Damerau-Levenshtein typo tolerance, domain intent detection,
 * semantic vector embeddings (deterministic 128-dim local + optional external provider),
 * and optional AI reranking with automatic graceful fallback.
 */

export const EMBEDDING_DIMS = 128;

export const STOPWORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "but", "by", "can", "do", "does",
  "for", "from", "get", "how", "i", "if", "in", "into", "is", "it", "its", "me",
  "my", "need", "of", "on", "or", "our", "should", "so", "some", "that", "the",
  "their", "them", "there", "these", "they", "this", "to", "us", "want", "was",
  "we", "what", "when", "where", "which", "who", "why", "will", "with", "would",
  "you", "your", "help", "find", "make", "looking", "please", "best", "good",
]);

// Domain ontology clusters mapped to semantic vector basis dimensions [0..31]
// Remaining [32..127] encode hashed character trigrams & token stems for fine similarity.
const SEMANTIC_CONCEPTS = [
  {
    id: "web-development",
    terms: [
      "website", "web", "webapp", "application", "portal", "frontend", "fullstack",
      "full-stack", "nextjs", "react", "mern", "javascript", "typescript", "html",
      "site", "landing", "ui", "ux", "design", "figma", "dashboard", "software",
      "company website", "business website", "build website", "custom web",
    ],
  },
  {
    id: "seo-visibility",
    terms: [
      "seo", "rank", "ranking", "google", "search", "visibility", "organic", "traffic",
      "traffic", "geo", "aeo", "serp", "keywords", "sitemap", "schema", "core web vitals",
      "speed", "performance", "lighthouse", "crawl", "index", "famous", "discover",
      "online presence", "digital marketing", "marketing", "branding", "brand",
      "social media", "email marketing", "leads", "conversion", "promote", "grow",
    ],
  },
  {
    id: "ai-automation",
    terms: [
      "ai", "artificial intelligence", "agent", "agents", "automation", "automate",
      "workflow", "workflows", "llm", "chatbot", "chatbots", "rag", "gpt", "openai",
      "langchain", "n8n", "bot", "assistant", "intelligent", "machine learning",
      "copilot", "prompt", "vector", "knowledge base", "ocr", "document processing",
    ],
  },
  {
    id: "saas-backend",
    terms: [
      "saas", "backend", "api", "rest", "graphql", "nodejs", "node", "express",
      "python", "mongodb", "postgresql", "database", "architecture", "cloud", "aws",
      "microservices", "scalable", "scalability", "multi-tenant", "mvp", "startup",
      "server", "security", "auth", "redis", "devops",
    ],
  },
  {
    id: "ecommerce-marketplace",
    terms: [
      "ecommerce", "e-commerce", "store", "shop", "shopify", "woocommerce", "amazon",
      "flipkart", "marketplace", "seller", "catalog", "cataloging", "ppc", "ads",
      "advertising", "payout", "reconciliation", "inventory", "checkout", "cart",
      "payments", "account management", "seller training",
    ],
  },
  {
    id: "pricing-consultation",
    terms: [
      "price", "pricing", "cost", "budget", "quote", "estimate", "plan", "packages",
      "contact", "call", "consult", "consultation", "book", "hire", "schedule",
      "meeting", "discovery", "email", "phone", "whatsapp", "support", "project",
    ],
  },
  {
    id: "company-proof",
    terms: [
      "about", "kraviona", "amar", "kumar", "team", "founder", "engineer", "case study",
      "case studies", "portfolio", "work", "projects", "gallery", "solutions",
      "fintech", "healthcare", "logistics", "real estate", "edtech", "careers", "jobs",
      "hiring", "delhi", "noida", "india",
    ],
  },
  {
    id: "guides-resources",
    terms: [
      "blog", "article", "articles", "guide", "guides", "tutorial", "news", "trends",
      "category", "categories", "faq", "faqs", "question", "learn", "checklist",
      "resources", "documentation",
    ],
  },
];

// Synonym / query-expansion dictionary for natural-language queries
const SYNONYM_MAP = {
  website: ["web development", "custom web application", "nextjs", "full-stack", "instant website"],
  webapp: ["web app development", "saas", "mern stack", "react", "nodejs"],
  rank: ["technical seo", "seo", "search ranking", "google", "web performance"],
  google: ["technical seo", "seo", "search engine", "geo", "digital marketing"],
  visibility: ["technical seo", "digital marketing", "brand identity", "geo", "social media"],
  famous: ["digital marketing", "branding", "technical seo", "social media marketing", "online presence"],
  popular: ["digital marketing", "branding", "technical seo", "social media marketing"],
  traffic: ["technical seo", "digital marketing", "web performance", "content"],
  leads: ["digital marketing", "seo", "email marketing", "ai chatbot", "contact"],
  automate: ["ai automation", "workflow automation", "ai agent", "chatbot"],
  automation: ["ai automation", "workflows", "ai agents", "n8n", "langchain"],
  chatbot: ["ai chatbot development", "rag", "conversational ai", "whatsapp bot"],
  bot: ["ai chatbot development", "ai automation"],
  ai: ["ai automation", "ai chatbot development", "llm", "generative ai", "agents"],
  saas: ["saas development", "backend architecture", "multi-tenant", "api development"],
  api: ["api development", "backend development", "nodejs", "database architecture"],
  db: ["database architecture", "mongodb", "postgresql"],
  database: ["database architecture", "backend development", "mongodb", "postgresql"],
  slow: ["web performance optimization", "core web vitals", "speed", "technical seo"],
  speed: ["web performance optimization", "core web vitals", "performance"],
  design: ["ui ux design", "brand identity", "frontend", "figma"],
  store: ["ecommerce development marketing", "marketplace seller", "shopify"],
  shop: ["ecommerce development marketing", "marketplace seller"],
  amazon: ["account management", "cataloging", "advertising", "marketplace seller"],
  flipkart: ["account management", "cataloging", "advertising", "marketplace seller"],
  cost: ["pricing", "consultation", "packages", "quote"],
  hire: ["contact", "pricing", "careers", "consultation"],
  job: ["careers", "team"],
  jobs: ["careers", "team"],
  work: ["case studies", "gallery", "solutions", "careers"],
  examples: ["case studies", "gallery", "portfolio"],
  founder: ["amar kumar", "about", "team"],
  noida: ["delhi ncr", "about", "contact", "services"],
  delhi: ["east delhi", "delhi ncr", "about", "contact", "services"],
};

const INTENT_RULES = [
  {
    intent: "ai-automation",
    label: "AI & Workflow Automation",
    patterns: [
      /\b(ai|artificial intelligence|llm|rag|gpt|agent|agents|chatbot|chatbots|automate|automation|workflow|workflows|bot|copilot|n8n|langchain)\b/i,
    ],
    boostCategories: ["performance-ai", "AI & Automation Solutions", "AI"],
    boostUrls: ["/services/ai-automation", "/services/ai-chatbot-development", "/services/performance-ai", "/solutions"],
  },
  {
    intent: "seo-visibility",
    label: "SEO, GEO & Online Growth",
    patterns: [
      /\b(seo|rank|ranking|google|serp|visibility|famous|online presence|traffic|organic|geo|aeo|search engine|core web vitals|lighthouse|speed|slow|marketing|branding|social media|email campaign|promote|grow)\b/i,
    ],
    boostCategories: ["branding-marketing", "Digital Marketing Services", "performance-ai", "SEO"],
    boostUrls: [
      "/services/technical-seo",
      "/services/digital-marketing",
      "/services/web-performance-optimization",
      "/services/branding-marketing",
      "/services/social-media-marketing",
      "/services/brand-identity",
    ],
  },
  {
    intent: "web-development",
    label: "Web & Software Engineering",
    patterns: [
      /\b(website|web app|webapp|web application|software|portal|frontend|full-?stack|mern|next\.?js|react|node\.?js|ui\/?ux|figma|build a site|company site|business site|landing page)\b/i,
    ],
    boostCategories: ["web-development", "IT & Technology Services"],
    boostUrls: [
      "/services/web-app-development",
      "/services/full-stack-development",
      "/services/nextjs-development",
      "/services/mern-stack-development",
      "/services/web-development",
      "/instant-website-development-deployment",
    ],
  },
  {
    intent: "saas-backend",
    label: "SaaS, APIs & Backend Architecture",
    patterns: [
      /\b(saas|multi-?tenant|mvp|backend|api|rest|graphql|database|mongodb|postgres|postgresql|redis|microservice|cloud|aws|architecture)\b/i,
    ],
    boostCategories: ["backend-architecture", "SaaS & Software Products"],
    boostUrls: [
      "/services/saas-development",
      "/services/backend-development",
      "/services/api-development",
      "/services/database-architecture",
      "/services/backend-architecture",
    ],
  },
  {
    intent: "ecommerce",
    label: "E-Commerce & Marketplace Seller Growth",
    patterns: [
      /\b(e-?commerce|store|storefront|shopify|woocommerce|amazon|flipkart|marketplace|seller|catalog|cataloging|ppc|payout|reconciliation|accounting)\b/i,
    ],
    boostCategories: ["marketplace-seller", "E-commerce Solutions"],
    boostUrls: [
      "/services/ecommerce-development-marketing",
      "/services/marketplace-seller",
      "/services/account-management",
      "/services/cataloging",
      "/services/advertising",
    ],
  },
  {
    intent: "pricing-consultation",
    label: "Pricing & Project Consultation",
    patterns: [
      /\b(price|pricing|cost|budget|quote|estimate|plan|packages|contact|call|consult|consultation|schedule|meeting|phone|whatsapp|email)\b/i,
    ],
    boostCategories: ["Pricing", "Company"],
    boostUrls: ["/pricing", "/contact", "/instant-website-development-deployment"],
  },
  {
    intent: "careers",
    label: "Careers & Team",
    patterns: [
      /\b(career|careers|job|jobs|hiring|internship|intern|join kraviona|opening|openings|vacancy|team|founder|amar kumar)\b/i,
    ],
    boostCategories: ["Careers", "Company", "Team"],
    boostUrls: ["/careers", "/team", "/authors/amar-kumar", "/about"],
  },
  {
    intent: "case-studies",
    label: "Case Studies & Industry Solutions",
    patterns: [
      /\b(case stud|portfolio|examples|past work|gallery|solutions|fintech|healthcare|real estate|logistics|edtech)\b/i,
    ],
    boostCategories: ["Case Studies", "Solutions", "Portfolio"],
    boostUrls: ["/case-studies", "/solutions", "/gallery"],
  },
];

export function stripHtml(input = "") {
  return String(input || "")
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function sanitizeSearchQuery(raw = "") {
  return String(raw || "")
    // eslint-disable-next-line no-control-regex -- Strip ASCII controls from search input.
    .replace(/[\u0000-\u001F\u007F<>`$\\{}[\]]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
}

export function normalizeQuery(raw = "") {
  return sanitizeSearchQuery(raw)
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9+.#/\-\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(text = "", { removeStopwords = true } = {}) {
  const clean = normalizeQuery(text);
  if (!clean) return [];
  const rawTokens = clean
    .split(/[\s/]+/)
    .map((t) => t.replace(/^[-.]+|[-.]+$/g, ""))
    .filter((t) => t.length >= 2);
  if (!removeStopwords) return rawTokens;
  const filtered = rawTokens.filter((t) => !STOPWORDS.has(t));
  return filtered.length ? filtered : rawTokens;
}

export function stemToken(token = "") {
  const t = String(token || "").toLowerCase();
  if (t.length <= 3) return t;
  if (t.endsWith("ies") && t.length > 4) return `${t.slice(0, -3)}y`;
  if (t.endsWith("ing") && t.length > 5) return t.slice(0, -3);
  if (t.endsWith("ied") && t.length > 4) return `${t.slice(0, -3)}y`;
  if (t.endsWith("ed") && t.length > 4) return t.slice(0, -2);
  if (t.endsWith("es") && t.length > 4) return t.slice(0, -2);
  if (t.endsWith("s") && !t.endsWith("ss") && t.length > 3) return t.slice(0, -1);
  return t;
}

/**
 * Optimal string alignment (restricted Damerau-Levenshtein) distance with early threshold exit.
 */
export function damerauLevenshtein(a = "", b = "") {
  const s = a.toLowerCase();
  const t = b.toLowerCase();
  if (s === t) return 0;
  const n = s.length;
  const m = t.length;
  if (!n) return m;
  if (!m) return n;
  if (Math.abs(n - m) > 3) return Math.abs(n - m);

  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 0; i <= n; i++) dp[i][0] = i;
  for (let j = 0; j <= m; j++) dp[0][j] = j;

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      );
      if (i > 1 && j > 1 && s[i - 1] === t[j - 2] && s[i - 2] === t[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[n][m];
}

/**
 * Corrects obvious spelling mistakes against the indexed vocabulary without distorting valid short words.
 */
export function correctQueryTypos(tokens = [], vocabularySet = new Set()) {
  if (!tokens.length || !vocabularySet.size) {
    return { correctedTokens: tokens, didCorrect: false, corrections: {} };
  }

  const vocabArray = Array.from(vocabularySet).filter((w) => w.length >= 3);
  const correctedTokens = [];
  const corrections = {};
  let didCorrect = false;

  for (const token of tokens) {
    if (token.length < 3 || vocabularySet.has(token) || /^\d+$/.test(token)) {
      correctedTokens.push(token);
      continue;
    }

    const maxDist = token.length >= 7 ? 2 : 1;
    let bestWord = token;
    let bestDist = maxDist + 1;

    for (const candidate of vocabArray) {
      if (Math.abs(candidate.length - token.length) > maxDist) continue;
      // Fast first-char check for short words when maxDist === 1
      if (maxDist === 1 && candidate[0] !== token[0] && candidate[1] !== token[0] && token[1] !== candidate[0]) {
        continue;
      }
      const dist = damerauLevenshtein(token, candidate);
      if (dist < bestDist) {
        bestDist = dist;
        bestWord = candidate;
        if (dist === 1 && candidate[0] === token[0]) break;
      }
    }

    if (bestWord !== token && bestDist <= maxDist) {
      correctedTokens.push(bestWord);
      corrections[token] = bestWord;
      didCorrect = true;
    } else {
      correctedTokens.push(token);
    }
  }

  return { correctedTokens, didCorrect, corrections };
}

export function expandTokensWithSynonyms(tokens = []) {
  const expanded = new Set(tokens);
  for (const token of tokens) {
    const stem = stemToken(token);
    for (const key of [token, stem]) {
      const syns = SYNONYM_MAP[key];
      if (!syns) continue;
      for (const phrase of syns) {
        for (const subToken of tokenize(phrase, { removeStopwords: false })) {
          expanded.add(subToken);
        }
      }
    }
  }
  return Array.from(expanded);
}

export function detectQueryIntent(normalizedQuery = "", expandedTokens = []) {
  const combined = `${normalizedQuery} ${expandedTokens.join(" ")}`.trim();
  const matchedIntents = [];

  for (const rule of INTENT_RULES) {
    let score = 0;
    for (const pattern of rule.patterns) {
      if (pattern.test(combined)) score += 2;
      if (pattern.test(normalizedQuery)) score += 3;
    }
    if (score > 0) {
      matchedIntents.push({ ...rule, score });
    }
  }

  matchedIntents.sort((a, b) => b.score - a.score);
  const primary = matchedIntents[0] || {
    intent: "general",
    label: "All Kraviona Capabilities",
    boostCategories: [],
    boostUrls: ["/services", "/solutions", "/case-studies", "/contact"],
    score: 0,
  };

  return {
    primaryIntent: primary.intent,
    intentLabel: primary.label,
    boostCategories: Array.from(new Set(matchedIntents.flatMap((m) => m.boostCategories))),
    boostUrls: Array.from(new Set(matchedIntents.flatMap((m) => m.boostUrls))),
    allIntents: matchedIntents.map((m) => m.intent),
  };
}

function fnv1aHash(str = "") {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
  }
  return hash >>> 0;
}

/**
 * Deterministic normalized 128-dim semantic embedding vector:
 * - First 32 dims capture macro semantic domain clusters + synonyms
 * - Remaining 96 dims capture character trigram + stemmed word hashes
 * Produces reliable cosine similarity without external API keys or latency.
 */
export function computeSemanticEmbedding(text = "") {
  const vec = new Array(EMBEDDING_DIMS).fill(0);
  const normalized = normalizeQuery(text);
  if (!normalized) return vec;

  const baseTokens = tokenize(normalized, { removeStopwords: true });
  const expanded = expandTokensWithSynonyms(baseTokens);

  // Macro semantic concept dimensions [0..31]
  SEMANTIC_CONCEPTS.forEach((concept, idx) => {
    const slotBase = (idx * 4) % 32;
    let weight = 0;
    for (const term of concept.terms) {
      if (normalized.includes(term)) {
        weight += term.includes(" ") ? 2.4 : 1.4;
      } else if (expanded.includes(term)) {
        weight += 0.9;
      }
    }
    if (weight > 0) {
      vec[slotBase] += weight;
      vec[slotBase + 1] += weight * 0.7;
    }
  });

  // Character trigrams & token stems across dimensions [32..127]
  const HASH_SPACE = EMBEDDING_DIMS - 32;
  for (const token of expanded) {
    const isOriginal = baseTokens.includes(token);
    const baseWeight = isOriginal ? 1.5 : 0.65;
    const stem = stemToken(token);
    const idx = 32 + (fnv1aHash(stem) % HASH_SPACE);
    vec[idx] += baseWeight;

    const padded = `_${token}_`;
    for (let i = 0; i <= padded.length - 3; i++) {
      const trigram = padded.slice(i, i + 3);
      const triIdx = 32 + (fnv1aHash(trigram) % HASH_SPACE);
      vec[triIdx] += baseWeight * 0.35;
    }
  }

  let mag = 0;
  for (let i = 0; i < vec.length; i++) mag += vec[i] * vec[i];
  mag = Math.sqrt(mag);
  if (mag === 0) return vec;
  return vec.map((v) => Number((v / mag).toFixed(6)));
}

export function cosineSimilarity(vecA = [], vecB = []) {
  if (!Array.isArray(vecA) || !Array.isArray(vecB) || !vecA.length || vecA.length !== vecB.length) {
    return 0;
  }
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < vecA.length; i++) {
    const a = vecA[i] || 0;
    const b = vecB[i] || 0;
    dot += a * b;
    magA += a * a;
    magB += b * b;
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom > 0 ? Math.max(0, Math.min(1, dot / denom)) : 0;
}

export function getAIProviderConfig() {
  const openAiKey = (process.env.OPENAI_API_KEY || "").trim();
  const baseUrl = (process.env.AI_BASE_URL || "https://api.openai.com/v1").trim().replace(/\/+$/, "");
  const embeddingModel = (process.env.AI_EMBEDDING_MODEL || "text-embedding-3-small").trim();
  const rerankModel = (process.env.AI_RERANK_MODEL || "gpt-4o-mini").trim();
  const localAiUrl = (process.env.LOCAL_AI_URL || "").trim().replace(/\/+$/, "");
  const localAiModel = (process.env.LOCAL_AI_MODEL || "qwen2.5:0.5b").trim();
  const aiSearchEnabled = process.env.AI_SEARCH_ENABLED !== "false";

  return {
    aiSearchEnabled,
    hasExternalApi: Boolean(openAiKey && aiSearchEnabled),
    hasLocalOllama: Boolean(localAiUrl && aiSearchEnabled),
    openAiKey,
    baseUrl,
    embeddingModel,
    rerankModel,
    localAiUrl,
    localAiModel,
  };
}

/**
 * Optional external embedding request (OpenAI-compatible). Never throws — returns null on failure.
 */
export async function fetchExternalEmbedding(text = "") {
  const cfg = getAIProviderConfig();
  if (!cfg.hasExternalApi || !text.trim()) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`${cfg.baseUrl}/embeddings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.openAiKey}`,
      },
      body: JSON.stringify({
        model: cfg.embeddingModel,
        input: text.slice(0, 1500),
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    const emb = data?.data?.[0]?.embedding;
    return Array.isArray(emb) && emb.length ? emb : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Optional AI semantic reranking across top candidate docs (strictly grounded IDs, never invents URLs).
 * Safely returns null if AI provider is unconfigured, disabled, slow, or fails.
 */
export async function rerankCandidatesWithAI(query, candidates = []) {
  const cfg = getAIProviderConfig();
  if (!candidates.length || (!cfg.hasExternalApi && !cfg.hasLocalOllama)) {
    return null;
  }

  const compactCandidates = candidates.slice(0, 10).map((c) => ({
    id: c.docId,
    title: c.title,
    type: c.sourceType,
    category: c.category,
    summary: (c.description || "").slice(0, 160),
  }));

  const prompt = [
    "Rank these real Kraviona website pages from most helpful to least helpful for the user query.",
    "Return ONLY valid JSON: {\"orderedIds\": [\"id1\", \"id2\"], \"intentSummary\": \"short phrase\"}.",
    "Never invent IDs.",
    `Query: ${JSON.stringify(query)}`,
    `Candidates: ${JSON.stringify(compactCandidates)}`,
  ].join("\n");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    if (cfg.hasExternalApi) {
      const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${cfg.openAiKey}`,
        },
        body: JSON.stringify({
          model: cfg.rerankModel,
          temperature: 0,
          max_tokens: 220,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: "You are a search relevance reranker. Output JSON only." },
            { role: "user", content: prompt },
          ],
        }),
        signal: controller.signal,
      });
      if (!res.ok) return null;
      const json = await res.json();
      const raw = json?.choices?.[0]?.message?.content;
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed?.orderedIds) ? parsed : null;
    }

    if (cfg.hasLocalOllama) {
      const res = await fetch(`${cfg.localAiUrl}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: cfg.localAiModel,
          prompt,
          stream: false,
          format: "json",
          options: { temperature: 0, num_predict: 180 },
        }),
        signal: controller.signal,
      });
      if (!res.ok) return null;
      const json = await res.json();
      const parsed = JSON.parse(json?.response || "{}");
      return Array.isArray(parsed?.orderedIds) ? parsed : null;
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
