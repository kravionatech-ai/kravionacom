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
    title: "GPT-6 and Claude Fable 5.1: model releases and costs",
    summary: "Compare model release notes, cache pricing and context limits for GPT-6 and Claude Fable 5.1.",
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
    title: "August AI news and the NVIDIA agreement follow-up",
    summary: "Review AI product announcements, usage measures and security reporting from August, with a follow-up on the NVIDIA agreement.",
  },
  "nvidia-250-billion-ai-supremacy-race-2026": {
    title: "NVIDIA and AI infrastructure: how financing works",
    summary: "Distinguish investment plans, financing guarantees and equipment leases when reading AI infrastructure news.",
  },
};

const figure = /\d[.,\d]*\s*(?:%|million|billion|crore|lakh)|₹\s*\d|\$\d|Rs\.?\s*\d|\d,\d{3}|\d+\s*(?:LPA|days|weeks)|\d+[BMK]\b/i;

export function reviewArticlePreview(post) {
  if (!post?.slug || !Object.hasOwn(previews, post.slug)) return post;
  const { title, summary } = previews[post.slug];
  const result = { ...post };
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
