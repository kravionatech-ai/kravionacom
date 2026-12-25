import { normalizeExcerpt } from "./articleExcerpt.mjs";

// Shared by cards, feeds, page metadata and social previews. Keep article
// slugs, publication dates and unrelated CMS fields intact.
const previews = {
  "how-to-choose-the-right-tech-stack-for-your-business-2026": {
    summary: "Compare technology stacks using the skills, maintenance work and integrations your product needs.",
  },
  "best-ai-tools-for-freelancers-india-2026": {
    title: "How to choose AI tools for freelance work in India",
    summary: "Choose AI tools for freelance work by testing a client task, checking licensing terms and comparing recurring costs.",
  },
  "javascript-vs-typescript-the-real-difference": {
    summary: "Compare JavaScript and TypeScript through runtime behaviour, editor checks and the cost of maintaining shared code.",
  },
  "web3-gaming-2026-play-to-earn-play-and-own-india": {
    summary: "Explore how game economies handle rewards, ownership and withdrawals, and what happens when players leave.",
  },
  "n8n-automation-agency-india": {
    summary: "Compare workflow costs and learn how to handle retries, missing documents and duplicate events in n8n.",
  },
  "google-search-traffic-drop-2026": {
    summary: "Use Search Console to separate changes in query mix, search impressions and click-through rates.",
  },
  "benefits-of-artificial-intelligence-in-business": {
    summary: "Assess AI in customer service, forecasting and reconciliation by measuring the work people still need to do.",
  },
  "chatgpt-6-vs-fable-5-1-september-2026": {
    title: "ChatGPT-6 (GPT-6) vs Claude Fable 5.1: Sept 2026 Costs",
    summary: "Compare ChatGPT-6 (GPT-6) and Claude Fable 5.1 across September 2026 releases, prompt caching, context limits, and real API workload pricing.",
  },
  "tokenized-real-world-assets-blockchain-2026": {
    summary: "Trace the rights, records and settlement process behind a tokenised asset.",
  },
  "best-ai-personal-finance-apps-2026": {
    summary: "Check how a budgeting app handles recurring costs, reversed purchases and account permissions.",
  },
  "ai-agents-india-2026": {
    title: "AI agents in India: adoption, controls and operating costs",
    summary: "Review the approvals, data access and operating costs involved in running AI agents in India.",
  },
  "nvidia-acquires-hugging-face-12-9-billion-open-source-ai-india": {
    title: "NVIDIA agrees to acquire Hugging Face: developer impact",
    summary: "NVIDIA announced an agreement to acquire Hugging Face. Check what the announcement says about model access and infrastructure.",
  },
  "zero-trust-security-guide-2026": {
    summary: "Check application permissions, account recovery and access revocation when evaluating zero trust controls.",
  },
  "chatgpt-ads-india-2026-what-it-means": {
    summary: "Distinguish ChatGPT advertising tests from local availability and learn how to identify a sponsored placement.",
  },
  "lt-india-largest-ai-factory-nvidia-b300-chennai-together-ai": {
    title: "Chennai AI infrastructure: how to assess capacity reports",
    summary: "Assess reports about Chennai AI infrastructure against equipment orders, commissioning and available compute.",
  },
  "chatgpt-plus-price-india-2026-gpt-56-plans-inr": {
    summary: "Compare ChatGPT subscription terms in India with separate API charges and check your renewal price.",
  },
  "ai-trends-august-2026-what-is-changing": {
    summary: "How to compare AI model pricing, benchmark results and the cost of real application workloads.",
  },
  "latest-ai-news-august-2026": {
    title: "AI News August 2026: OpenAI Launches, Models & NVIDIA Deal",
    summary: "Catch up on August 2026 AI news: major OpenAI and frontier model product launches, enterprise adoption milestones, security alerts, and the NVIDIA deal.",
  },
  "nvidia-250-billion-ai-supremacy-race-2026": {
    title: "NVIDIA AI Infrastructure Race 2026: Financing & Compute",
    summary: "Break down the 2026 NVIDIA and OpenAI AI infrastructure race: financing structures, GPU lease terms, hyperscaler demand, and compute cost drivers.",
  },
};

const figure = /\d[.,\d]*\s*(?:%|million|billion|crore|lakh)|₹\s*\d|\$\d|Rs\.?\s*\d|\d,\d{3}|\d+\s*(?:LPA|days|weeks)|\d+[BMK]\b/i;

const imageSubjects = {
  "ultimate-mern-stack-developer-roadmap-2026": "MongoDB and Atlas Vector Search",
  "nvidia-acquires-hugging-face-12-9-billion-open-source-ai-india": "NVIDIA and Hugging Face",
  "chatgpt-ads-india-2026-what-it-means": "ChatGPT advertising in India",
  "lt-india-largest-ai-factory-nvidia-b300-chennai-together-ai": "L&T and AI infrastructure in Chennai",
  "chatgpt-plus-price-india-2026-gpt-56-plans-inr": "ChatGPT subscription options in India",
  "github-down-august-2026-outage-what-happened": "GitHub service disruption",
  "latest-ai-news-august-2026": "AI news from August 2026",
  "nvidia-250-billion-ai-supremacy-race-2026": "NVIDIA and AI infrastructure",
};

export function reviewArticlePreview(post) {
  if (!post) return post;
  const normalized = post.excerpt ? { ...post, excerpt: normalizeExcerpt(post.excerpt) } : post;
  if (!post.slug) return normalized;
  const subject = Object.hasOwn(imageSubjects, post.slug) && imageSubjects[post.slug];
  const preview = Object.hasOwn(previews, post.slug) && previews[post.slug];
  if (!subject && !preview) return normalized;
  const result = { ...normalized };
  if (subject) {
    const reviewImage = (image) => {
      if (!image || typeof image !== "object") return image;
      const reviewed = { ...image };
      for (const key of ["altText", "caption"]) {
        if (figure.test(image[key]) || /\d+\s*hours/i.test(image[key])) reviewed[key] = subject;
      }
      return reviewed;
    };
    for (const key of ["featuredImage", "bannerImage"]) {
      if (post[key]) result[key] = reviewImage(post[key]);
    }
    if (Array.isArray(post.gallery)) result.gallery = post.gallery.map(reviewImage);
  }
  if (!preview) return result;
  const { title, summary } = preview;
  for (const key of ["excerpt", "description", "metaDescription", "ogDescription", "twitterDescription"]) {
    if (figure.test(post[key] || "")) result[key] = summary;
  }
  if (title) {
    for (const key of ["title", "metaTitle", "ogTitle", "twitterTitle"]) {
      if (figure.test(post[key] || "") || /coming in september|buying hugging face/i.test(post[key] || "")) {
        result[key] = title;
      }
    }
  }
  return result;
}
