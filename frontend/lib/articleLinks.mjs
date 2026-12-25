// Only observed permanent redirects whose final targets returned 200 on www.
const targets = new Map(Object.entries({
  "/next-gen-web-development/website-development-company-in-delhi": "/services/web-app-development",
  "/next-gen-web-development/what-is-mern-stack-the-complete-2026-guide-for-developer": "/mern-stack/what-is-mern-stack-2026",
  "/next-gen-web-development/why-choosing-a-top-mern-stack-development-company-in-india-changes-the-game": "/services/mern-stack-development",
  "/web-performance/mern-stack-development-company-in-india": "/services/mern-stack-development",
  "/ai-and-automation/best-ai-automation-company-in-delhi-how-businesses-are-growing-smarter-in-2025": "/services/ai-automation",
  "/mern-stack/reactjs-development-company-india": "/services/react-development",
  "/technical-seo/technical-seo-agency-delhi": "/services/technical-seo",
  "/next-gen-web-development/what-is-mern-stack-the-complete-2026-guide-for-developers": "/mern-stack/what-is-mern-stack-2026",
  "/mern-stack/mern-stack-development-company-delhi": "/services/mern-stack-development",
  "/autonomous-ai-agents-hacking-critical-infrastructure-2026": "/ai-and-automation/zero-trust-security-guide-2026",
  "/blog/ai-agents-2026-autonomous-ai-replacing-traditional-automation": "/ai-news/ai-agents-2026-autonomous-ai-replacing-traditional-automation",
  "/blog/best-ai-tools-for-freelancers-india-2026": "/ai-and-automation/best-ai-tools-for-freelancers-india-2026",
  "/blog/claude-code-vs-cursor-vs-github-copilot-2026-india": "/ai-and-automation/claude-code-vs-cursor-vs-github-copilot-2026-india",
  "/blog/ai-trends-august-2026-what-is-changing": "/ai-news/ai-trends-august-2026-what-is-changing",
  "/blog/vibe-coding-kya-hai-2026-guide-india": "/ai-news/vibe-coding-kya-hai-2026-guide-india",
  "/blog/what-is-mern-stack-the-complete-2026-guide-for-developers": "/mern-stack/what-is-mern-stack-2026",
  "/blog/latest-ai-news-august-2026": "/ai-news/latest-ai-news-august-2026",
  "/blog/ai-chatbots-guide": "/next-gen-web-development/ai-chatbots-guide",
  "/blog/core-web-vitals-2026-guide": "/next-gen-web-development/core-web-vitals-2026-guide",
  "/blog/mern-stack-for-enterprise-and-business-applications-a-practical-2026-guide": "/mern-stack/mern-stack-for-enterprise-and-business-applications-a-practical-2026-guide",
  "/blog/chatgpt-plus-price-india-2026-gpt-56-plans-inr": "/ai-news/chatgpt-plus-price-india-2026-gpt-56-plans-inr",
  "/blog/n8n-automation-agency-india": "/ai-and-automation/n8n-automation-agency-india",
  "/blog/ai-workflow-automation-for-businesses": "/ai-and-automation/ai-workflow-automation-for-businesses",
  "/blog/github-down-august-2026-outage-what-happened": "/ai-news/github-down-august-2026-outage-what-happened",
  "/blog/mern-stack-development-company-delhi": "/services/mern-stack-development",
  "/blog/web3-trends-2026-rwa-depin-ai-blockchain-india": "/web-3-development/web3-trends-2026-rwa-depin-ai-blockchain-india",
  "/blog/best-web3-development-tools-in-2026-the-real-stack-not-another-recycled-list": "/web-3-development/best-web3-development-tools-in-2026-the-real-stack-not-another-recycled-list",
  "/blog/10-game-changing-benefits-of-web3-the-future-of-ownership": "/web-3-development/10-game-changing-benefits-of-web3-the-future-of-ownership",
  "/blog/web3-for-businesses-a-practical-2026-guide-to-why-and-how-to-adopt-it": "/web-3-development/web3-for-businesses-a-practical-2026-guide-to-why-and-how-to-adopt-it",
  "/blog/blockchain-development-indian-businesses-guide-2026": "/blockchain/blockchain-development-indian-businesses-guide-2026",
  "/blog/what-is-technical-seo-2026": "/technical-seo/what-is-technical-seo-2026",
  "/blog/reactjs-development-company-india": "/services/react-development",
  "/blog/ultimate-mern-stack-developer-roadmap-2026": "/next-gen-web-development/ultimate-mern-stack-developer-roadmap-2026",
  "/blog/hire-mern-stack-developer-india": "/mern-stack/hire-mern-stack-developer-india",
  "/blog/mern-stack-development-company-in-india": "/services/mern-stack-development",
  "/services/node-js-development": "/services/nodejs-development",
  "/services/react-js-development": "/services/react-development",
  "/blog/what-is-mern-stack-2026": "/mern-stack/what-is-mern-stack-2026",
  "/blog/rise-of-autonomous-ai-agents-2026-essay": "/ai-and-automation/rise-of-autonomous-ai-agents-2026-essay",
  "/blog/website-development-company-in-delhi": "/services/web-app-development",
  "/blog/ai-tools-for-small-business": "/ai-and-automation/ai-tools-for-small-business",
  "/blog/how-to-use-chatgpt-for-business": "/ai-and-automation/how-to-use-chatgpt-for-business",
  "/blog/ai-automation-agency-india": "/services/ai-automation",
  "/blog/ai-revolutionizing-full-stack-web-development-2026": "/ai-and-automation/ai-revolutionizing-full-stack-web-development-2026",
  "/blog/10-benefits-of-artificial-intelligence-essay": "/ai-and-automation/10-benefits-of-artificial-intelligence-essay",
  "/blog/10-benefits-of-artificial-intelligence-essay-transforming-the-future-of-humanity": "/ai-and-automation/10-benefits-of-artificial-intelligence-essay",
  "/lt-india-largest-ai-factory-nvidia-b300-chennai-together-ai": "/ai-news/lt-india-largest-ai-factory-nvidia-b300-chennai-together-ai",
  "/model-context-protocol-complete-guide-2026": "/ai-and-automation/model-context-protocol-mcp-the-complete-2026-guide",
  "/model-context-protocol-mcp-the-complete-2026-guide": "/ai-and-automation/model-context-protocol-mcp-the-complete-2026-guide",
  "/zero-trust-security-guide-2026": "/ai-and-automation/zero-trust-security-guide-2026",
  "/ai-agents-2026-autonomous-ai-replacing-traditional-automation": "/ai-news/ai-agents-2026-autonomous-ai-replacing-traditional-automation",
  "/claude-code-vs-cursor-vs-github-copilot-2026-india": "/ai-and-automation/claude-code-vs-cursor-vs-github-copilot-2026-india",
  "/latest-ai-news-august-2026": "/ai-news/latest-ai-news-august-2026",
  "/ai-agents-india-2026": "/ai-news/ai-agents-india-2026",
  "/nvidia-250-billion-ai-supremacy-race-2026": "/ai-news/nvidia-250-billion-ai-supremacy-race-2026",
  "/ai-trends-august-2026-what-is-changing": "/ai-news/ai-trends-august-2026-what-is-changing",
  "/best-ai-tools-for-freelancers-india-2026": "/ai-and-automation/best-ai-tools-for-freelancers-india-2026",
}));

export function repairArticleLinks(html) {
  return String(html ?? "").replace(/<a\b[^>]*>/gi, tag =>
    tag.replace(/(\s+href\s*=\s*)(["'])(.*?)\2/i, (attribute, prefix, quote, href) => {
      if (href === "https://tracxn.com/d/explore/agentic-ai-startups-in-india/" ||
          href === "https://www.richify.ai/in/best-ai-personal-finance-app") {
        return ' title="Source unavailable at last link check"';
      }
      const isKravionaSite = /^https?:\/\/(?:www\.)?kraviona\.site(?:\/|$)/i.test(href);
      const isKravionaCom = /^https?:\/\/(?:www\.)?kraviona\.com(?:\/|$)/i.test(href);
      const path = href.replace(/^https?:\/\/(?:www\.)?kraviona\.(?:com|site)(?=\/|$)/i, "");
      const normalizedPath = isKravionaSite && !path ? "/" : path;
      const [key] = normalizedPath.split(/[?#]/);
      const target = targets.get(key);
      if (target) {
        return prefix + quote + target + normalizedPath.slice(key.length) + quote;
      }
      if (isKravionaSite || isKravionaCom) {
        const finalPath = normalizedPath.startsWith("/") ? normalizedPath : `/${normalizedPath}`;
        return prefix + quote + (finalPath === "/" ? "https://www.kraviona.com" : `https://www.kraviona.com${finalPath}`) + quote;
      }
      return attribute;
    })
  );
}
