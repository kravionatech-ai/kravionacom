// Verified Knowledge & Context-Aware Reasoning Engine for Kraviona Tech Advisor
// Supports English, Hindi & conversational Hinglish with direct, human-grade responses.

const HINGLISH_PATTERNS = [
  "kya", "kaise", "hai", "hain", "karna", "mujhe", "chahiye", "batao",
  "kaha", "kahan", "kaun", "kare", "sakta", "sakte", "mera", "meri",
  "banao", "banwana", "banwani", "kharidna", "rate", "paisa", "kitna",
  "namaste", "dhanyawad", "shukriya", "madad", "sampark", "kaam", "theek",
  "bhai", "karo", "do", "dena", "lagta", "kharcha", "aap", "hum", "chalta",
  "hoga", "hogi", "bataiye", "seekhna", "sikhao", "dikhao", "samjhao", "isme"
];

export const isHindiOrHinglish = (text = "") => {
  if (/[\u0900-\u097F]/.test(text)) return true;
  const words = text.toLowerCase().split(/\s+/);
  return words.some((w) => HINGLISH_PATTERNS.includes(w));
};

function buildPageAwareSummary(pageContext, hinglish, mode = "summarize") {
  const title = (pageContext?.title || pageContext?.h1 || "").replace(/\s*\|\s*Kraviona.*$/i, "").trim();
  const h1 = (pageContext?.h1 || "").trim();
  const headings = Array.isArray(pageContext?.headings) ? pageContext.headings.filter(Boolean).slice(0, 5) : [];
  const snippet = (pageContext?.contentSnippet || "").trim();
  const url = pageContext?.url || "/";

  if (!title && !h1 && !snippet) return null;

  const headingLabel = h1 || title;
  const cleanSnippet = snippet.length > 260 ? `${snippet.slice(0, 255).trim()}...` : snippet;
  const bulletHeadings = headings
    .filter((h) => h.toLowerCase() !== headingLabel.toLowerCase())
    .slice(0, 4)
    .map((h) => `• ${h}`)
    .join("\n");

  if (hinglish) {
    return {
      reply: `Aap abhi **${headingLabel}** page dekh rahe hain.\n\n${
        cleanSnippet ? `${cleanSnippet}\n\n` : ""
      }${bulletHeadings ? `**Is page ke main points:**\n${bulletHeadings}\n\n` : ""}Agar aap is topic par project discuss karna chahte hain to [Contact Page](/contact) par call book kar sakte hain ya [+91 96085 53167](tel:+919608553167) par baat kar sakte hain.`,
      sources: [
        { title: headingLabel || "Current Page", url, category: "Page Context" },
        { title: "Discuss Your Project", url: "/contact", category: "Contact" },
      ],
      type: mode === "explain" ? "page_explanation" : "page_summary",
    };
  }

  return {
    reply: `Here is a quick ${mode === "explain" ? "breakdown" : "summary"} of **${headingLabel}**:\n\n${
      cleanSnippet ? `${cleanSnippet}\n\n` : ""
    }${bulletHeadings ? `**Key sections covered on this page:**\n${bulletHeadings}\n\n` : ""}Want to apply this to your project? [Book a free 30-min consultation](/contact) or ask me a specific question about anything listed above.`,
    sources: [
      { title: headingLabel || "Current Page", url, category: "Page Context" },
      { title: "Book Consultation", url: "/contact", category: "Contact" },
    ],
    type: mode === "explain" ? "page_explanation" : "page_summary",
  };
}

export const getFallbackChatResponse = (query = "", pageContext = null) => {
  const q = String(query).toLowerCase().trim();
  const hinglish = isHindiOrHinglish(q);

  // 1. Page Context / Explain / Summarize Current Page (Check FIRST so it uses real pageContext!)
  if (/\b(explain (this |the )?page|summarize (this |the )?page|what is (this|the) page|is page|page summary|technical offerings and services presented|key offerings and business advantages of this page)\b/i.test(q)) {
    const mode = /explain/i.test(q) ? "explain" : "summarize";
    const dynamicSummary = buildPageAwareSummary(pageContext, hinglish, mode);
    if (dynamicSummary) return dynamicSummary;
  }

  // 2. Courtesy, Thanks & Goodbye
  if (/^(thanks|thank you|thx|dhanyawad|shukriya|bye|goodbye|ok|okay|theek hai|thik hai|great|awesome|badhiya|shandar)[\s!.]*$/i.test(q) || /\b(thank(s|\s+you)|dhanyawad|shukriya)\b/i.test(q)) {
    return {
      reply: hinglish
        ? "Aapka swagat hai! Agar koi aur sawal ho ya project discuss karna ho, to aap kabhi bhi pooch sakte hain ya WhatsApp [+91 96085 53167](tel:+919608553167) par message kar sakte hain."
        : "You're very welcome! If you have another question about our services, pricing, or tech stack, feel free to ask anytime or [schedule a quick call](/contact).",
      sources: [{ title: "Contact Kraviona", url: "/contact", category: "Contact" }],
      type: "courtesy",
    };
  }

  // 3. Greetings
  if (/^(hi|hello|hey|namaste|hii+|helo+|greetings|good\s+(morning|afternoon|evening|day)|kaise ho|kya haal hai|wassup)[\s!?.]*$/i.test(q)) {
    return {
      reply: hinglish
        ? `Namaste! Main Kraviona ka Tech Advisor hoon.\n\nAap mujhse in topics par seedha sawal pooch sakte hain:\n• **Web & SaaS Engineering**: Next.js, MERN Stack, Custom Web Apps, APIs\n• **AI & Automation**: AI Workflows, Custom Chatbots, n8n Pipelines\n• **Technical SEO & Speed**: Core Web Vitals, AEO/GEO, Audit\n• **Pricing & Contact**: Packages, timeline, ya discovery call\n\nAaj main aapki kis cheez mein madad karun?`
        : `Hello! I'm Kraviona's Tech Advisor.\n\nYou can ask me directly about:\n• **Custom Software & Web Apps**: Next.js, MERN Stack, Full-Stack & APIs\n• **AI & Automation**: Business workflow automation & custom chatbots\n• **Technical SEO & Speed**: Core Web Vitals, AEO/GEO & organic growth\n• **Pricing & Consultation**: Milestone plans, timelines & quotes\n\nWhat are you looking to build or improve today?`,
      sources: [
        { title: "Explore Services", url: "/services", category: "Services" },
        { title: "View Pricing", url: "/pricing", category: "Pricing" },
      ],
      type: "greeting",
    };
  }

  // 4. Founder & Leadership (Amar Kumar)
  if (/\b(founder|ceo|amar kumar|amar|lead engineer|owner|who founded|kiski company)\b/i.test(q)) {
    return {
      reply: hinglish
        ? `**Amar Kumar** Kraviona ke Founder aur Lead Systems Engineer hain.\n\n• **Focus**: MERN Stack, Next.js App Router, AI automation pipelines aur Technical SEO/GEO.\n• **Delivery Style**: Har project mein founder-led architecture review aur direct technical ownership.\n• **Connect**: [Amar Kumar Profile](/authors/amar-kumar) ya call [+91 96085 53167](tel:+919608553167).`
        : `**Amar Kumar** is the Founder & Lead Systems Engineer at Kraviona.\n\n• **Expertise**: MERN stack, Next.js, backend architecture, AI automation, and Technical SEO / GEO.\n• **Approach**: Clients work directly with senior engineering leadership from scoping to production launch.\n• **Profile**: [Amar Kumar](/authors/amar-kumar) | [Book a Discovery Call](/contact).`,
      sources: [
        { title: "Amar Kumar Profile", url: "/authors/amar-kumar", category: "Team" },
        { title: "Meet the Team", url: "/team", category: "Team" },
      ],
      type: "founder",
    };
  }

  // 5. About Kraviona
  if (/\b(who are you|what is kraviona|kraviona kya hai|about kraviona|about us|company overview)\b/i.test(q)) {
    return {
      reply: hinglish
        ? `**Kraviona** Delhi NCR (East Delhi) based ek full-stack software, AI automation, aur technical SEO company hai.\n\nHum startups aur growing businesses ke liye fast Next.js web apps, SaaS platforms, business workflow automations, aur search-ready digital systems build karte hain.\n\n• **Location**: East Delhi, Delhi 110092 (Remote + Global clients)\n• **Contact**: [contact@kraviona.com](mailto:contact@kraviona.com) | [+91 96085 53167](tel:+919608553167)`
        : `**Kraviona** is an engineering-led software, AI automation, and technical SEO company based in East Delhi, Delhi NCR, India.\n\nWe partner with startups and enterprises globally to build high-speed Next.js/MERN web applications, SaaS platforms, intelligent workflow automations, and search-optimized digital growth systems.\n\n• **Learn More**: [About Us](/about) | [Our Team](/team) | [Case Studies](/case-studies)`,
      sources: [
        { title: "About Kraviona", url: "/about", category: "Company" },
        { title: "Our Team", url: "/team", category: "Company" },
      ],
      type: "about",
    };
  }
  // 6. Specific Web Frameworks (MERN, Next.js, React, Node.js, Full-Stack)
  if (/\b(mern|mongodb express react node)\b/i.test(q)) {
    return {
      reply: hinglish
        ? `Kraviona **MERN Stack (MongoDB, Express.js, React, Node.js)** par scalable web apps build karta hai:\n\n• **Clean Architecture**: Modular APIs, JWT/RBAC security, aur MongoDB schema optimization.\n• **Speed & SEO**: React/Next.js SSR ke saath 90+ Lighthouse performance.\n• **Explore**: [MERN Stack Services](/services/mern-stack-development) | [What is MERN Stack Guide](/mern-stack/what-is-mern-stack-2026).`
        : `Kraviona delivers production **MERN Stack** (MongoDB, Express.js, React, Node.js) applications built for scale:\n\n• **Full-Stack Delivery**: Modular Express/Node APIs, secure RBAC auth, and indexed MongoDB schemas.\n• **Performance**: Optimized React & Next.js frontends engineered for sub-second loads.\n• **Details**: [MERN Stack Services](/services/mern-stack-development) | [Hire Guide](/mern-stack/hire-mern-stack-developer-india).`,
      sources: [
        { title: "MERN Stack Services", url: "/services/mern-stack-development", category: "Services" },
        { title: "MERN Guide", url: "/mern-stack/what-is-mern-stack-2026", category: "Blog" },
      ],
      type: "mern",
    };
  }

  if (/\b(next\.?js|react|node\.?js|full[- ]?stack|ui\/?ux|figma)\b/i.test(q)) {
    const isNext = /next\.?js/i.test(q);
    const isReact = /\breact\b/i.test(q);
    const isNode = /node\.?js/i.test(q);
    const isUi = /ui\/?ux|figma/i.test(q);
    const primaryUrl = isNext ? "/services/nextjs-development" : isReact ? "/services/react-development" : isNode ? "/services/nodejs-development" : isUi ? "/services/ui-ux-design" : "/services/full-stack-development";
    const primaryTitle = isNext ? "Next.js Development" : isReact ? "React.js Development" : isNode ? "Node.js Development" : isUi ? "UI/UX Design" : "Full-Stack Development";

    return {
      reply: hinglish
        ? `Haan, Kraviona **${primaryTitle}** mein specialized engineering provide karta hai:\n\n• **Modern Stack**: Next.js App Router, React 19, TypeScript, Node.js, aur Python APIs.\n• **Quality**: Core Web Vitals (< 1.8s LCP), responsive UI, aur clean maintainable code.\n• **Next Step**: [${primaryTitle}](/services) ya seedha call karein [+91 96085 53167](tel:+919608553167).`
        : `Yes — Kraviona specializes in **${primaryTitle}** with production-grade architecture:\n\n• **Core Engineering**: Next.js App Router, React, TypeScript, Node.js, and scalable cloud backends.\n• **Standards**: Sub-second Core Web Vitals, clean component/API boundaries, and full code ownership.\n• **Explore**: [${primaryTitle}](${primaryUrl}) or [Request a Quote](/contact).`,
      sources: [
        { title: primaryTitle, url: primaryUrl, category: "Services" },
        { title: "Request Quote", url: "/contact", category: "Contact" },
      ],
      type: "web_engineering",
    };
  }

  // 7. Tech Stack & Technologies
  if (/\b(tech stack|technologies|what tools|tools you use|stack kya hai|programming languages)\b/i.test(q)) {
    return {
      reply: hinglish
        ? `Kraviona ka core engineering stack:\n\n• **Frontend**: Next.js, React, TypeScript, Tailwind CSS\n• **Backend**: Node.js, Express, Python (FastAPI/Django), REST & GraphQL\n• **Data & Cache**: MongoDB, PostgreSQL, Redis, Pinecone\n• **AI & Cloud**: n8n, LangChain, OpenAI/Gemini/Claude, AWS, Docker, Vercel\n\nProject ke hisaab se best stack choose karne ke liye: [Contact Us](/contact).`
        : `Kraviona builds with a modern, battle-tested production stack:\n\n• **Frontend**: Next.js (App Router), React, TypeScript, Tailwind CSS\n• **Backend**: Node.js, Express.js, Python (FastAPI/Django), REST & GraphQL\n• **Databases**: MongoDB, PostgreSQL, Redis, Pinecone vector search\n• **AI & Cloud**: n8n, LangChain, OpenAI/Gemini/Claude, AWS, Docker, Vercel\n\nNeed help picking the right stack? Read our [Tech Stack Guide](/mern-stack/how-to-choose-the-right-tech-stack-for-your-business-2026) or [Talk to Us](/contact).`,
      sources: [
        { title: "Full-Stack Services", url: "/services/full-stack-development", category: "Services" },
        { title: "Tech Stack Guide", url: "/mern-stack/how-to-choose-the-right-tech-stack-for-your-business-2026", category: "Blog" },
      ],
      type: "tech_stack",
    };
  }

  // 8. AI Chatbots & RAG
  if (/\b(ai chatbot|chatbot|chatbots|rag|whatsapp bot|custom chatbot)\b/i.test(q)) {
    return {
      reply: hinglish
        ? `Kraviona businesses ke liye custom **AI Chatbots & Support Assistants** build karta hai:\n\n• **Company Data Grounded (RAG)**: Aapke docs, FAQs aur catalog par trained accurate answers.\n• **Channels**: Website widget, WhatsApp Business API, aur CRM lead capture.\n• **Languages**: English, Hindi aur Hinglish support.\n\nDetails dekhein: [AI Chatbot Development](/services/ai-chatbot-development) | [Pricing](/pricing).`
        : `Kraviona builds custom **AI Chatbots** grounded in your actual business knowledge:\n\n• **Zero-Fluff RAG**: Trained on your SOPs, product docs, and FAQs with guardrails.\n• **Omnichannel**: Deploy on Web, WhatsApp Business API, or internal support tools with CRM lead sync.\n• **Details**: [Custom AI Chatbot Development](/services/ai-chatbot-development) | [Buyer Guide](/ai-and-automation/ai-chatbot-development-company-india).`,
      sources: [
        { title: "AI Chatbot Development", url: "/services/ai-chatbot-development", category: "Services" },
        { title: "Pricing Plans", url: "/pricing", category: "Pricing" },
      ],
      type: "ai_chatbot",
    };
  }

  // 9. AI Workflow Automation, Agents & n8n
  if (/\b(ai agent|ai agents|autonomous|workflow automation|n8n|langchain|ai automation|automation|business process)\b/i.test(q)) {
    return {
      reply: hinglish
        ? `Kraviona repetitive manual kaam ko **AI Workflow Automation** aur **n8n pipelines** se automate karta hai:\n\n• **Workflows**: CRM, WhatsApp, Email, Google Sheets aur ERP tools ko connect karna.\n• **AI Agents & IDP**: Documents/invoices parse karna aur multi-step decisions automate karna.\n• **Explore**: [AI Workflow Automation Services](/services/ai-automation) | [n8n Automation Guide](/ai-and-automation/n8n-automation-agency-india).`
        : `Kraviona eliminates repetitive manual work with **AI Workflow Automation**:\n\n• **Pipeline Orchestration**: Custom n8n, Python, and webhook automations connecting your CRM, ERP, WhatsApp, and email.\n• **Intelligent Agents**: Document extraction (IDP/OCR), lead routing, and human-in-the-loop approvals.\n• **Explore**: [AI Workflow Automation Services](/services/ai-automation) | [Industry Solutions](/solutions).`,
      sources: [
        { title: "AI Workflow Automation", url: "/services/ai-automation", category: "Services" },
        { title: "Industry Solutions", url: "/solutions", category: "Solutions" },
      ],
      type: "ai_agents",
    };
  }

  // 10. Web Performance & Speed Optimization
  if (/\b(core web vitals|page speed|speed optimization|web performance|lcp|inp|cls|slow website|lighthouse)\b/i.test(q)) {
    return {
      reply: hinglish
        ? `Kraviona slow websites ko sub-second speed par optimize karta hai:\n\n• **Core Web Vitals Fix**: LCP (< 1.8s), INP (< 200ms) aur CLS (< 0.05) pass karwana.\n• **Code & Asset Tuning**: JS bundle reduction, image AVIF/WebP optimization, aur caching headers.\n• **Explore**: [Web Performance Optimization Services](/services/web-performance-optimization).`
        : `Kraviona fixes slow sites and failing **Core Web Vitals**:\n\n• **Metrics Targeted**: Sub-1.8s LCP, under-200ms INP, and near-zero CLS on mobile & desktop.\n• **Engineering Fixes**: JS bundle splitting, critical CSS, AVIF/WebP media, font loading, and edge caching.\n• **Explore**: [Web Performance Optimization](/services/web-performance-optimization) | [Technical SEO](/services/technical-seo).`,
      sources: [
        { title: "Web Performance Optimization", url: "/services/web-performance-optimization", category: "Services" },
        { title: "Technical SEO", url: "/services/technical-seo", category: "Services" },
      ],
      type: "performance",
    };
  }

  // 11. Technical SEO, AEO & GEO
  if (/\b(seo|technical seo|aeo|geo|ranking|google ranking|crawl budget|schema|canonical)\b/i.test(q)) {
    return {
      reply: hinglish
        ? `Kraviona Google Search (SEO) aur AI Search (AEO/GEO) dono ke liye websites optimize karta hai:\n\n• **Technical SEO Audits**: Crawl budget, canonical tags, duplicate content, XML sitemaps aur redirect fixes.\n• **AEO & GEO**: Structured JSON-LD schema aur direct answers taaki ChatGPT/Perplexity/Google AI aapki site cite kare.\n• **Explore**: [Technical SEO Services](/services/technical-seo) | [SEO Guides](/category/technical-seo).`
        : `Kraviona provides **Technical SEO, AEO & GEO** services built by engineers:\n\n• **Crawl & Index Hygiene**: Fixing canonicals, crawl waste, sitemaps, internal linking, and Core Web Vitals.\n• **AEO & GEO**: Rich JSON-LD schema and entity structuring for Google AI Overviews, Perplexity, and ChatGPT.\n• **Explore**: [Technical SEO Services](/services/technical-seo) | [Technical SEO Guides](/category/technical-seo).`,
      sources: [
        { title: "Technical SEO Services", url: "/services/technical-seo", category: "Services" },
        { title: "Technical SEO Guides", url: "/category/technical-seo", category: "Blog" },
      ],
      type: "seo",
    };
  }

  // 12. Digital Marketing, Social Media, Email, Brand Identity
  if (/\b(digital marketing|social media|email marketing|brand identity|branding|ppc|ads|lead generation)\b/i.test(q)) {
    return {
      reply: hinglish
        ? `Kraviona end-to-end **Digital Marketing & Brand Growth** services deta hai:\n\n• **Digital Marketing**: SEO, Google Ads aur conversion-focused landing pages ([Digital Marketing](/services/digital-marketing)).\n• **Social & Email**: Audience growth ([Social Media](/services/social-media-marketing)) aur automated email campaigns ([Email Marketing](/services/email-marketing)).\n• **Brand Identity**: Logo, typography aur design systems ([Brand Identity](/services/brand-identity)).`
        : `Kraviona offers focused growth & branding services:\n\n• **Performance Growth**: [Digital Marketing Agency](/services/digital-marketing) (SEO + paid acquisition)\n• **Channels**: [Social Media Marketing](/services/social-media-marketing) & [Email Marketing Automation](/services/email-marketing)\n• **Visual Systems**: [Brand Identity Design](/services/brand-identity)\n\nWant a growth audit? [Talk with our team](/contact).`,
      sources: [
        { title: "Digital Marketing", url: "/services/digital-marketing", category: "Services" },
        { title: "Branding & Marketing Hub", url: "/services/branding-marketing", category: "Services" },
      ],
      type: "marketing",
    };
  }
  // 13. SaaS, Backend, API & Database Architecture
  if (/\b(saas|mvp|multi[- ]?tenant|stripe|backend|api development|rest api|graphql|database|mongodb|postgresql|redis)\b/i.test(q)) {
    return {
      reply: hinglish
        ? `Kraviona scalable **SaaS Products & Backend Systems** engineer karta hai:\n\n• **SaaS & Rapid MVPs**: 4–8 weeks mein multi-tenant SaaS MVP + Stripe/Razorpay billing ([SaaS Development](/services/saas-development)).\n• **Backend & APIs**: Node.js/Python microservices ([Backend Development](/services/backend-development), [API Development](/services/api-development)).\n• **Databases**: MongoDB, PostgreSQL & Redis tuning ([Database Architecture](/services/database-architecture)).`
        : `Kraviona engineers production **SaaS platforms & backend architectures**:\n\n• **SaaS & MVPs**: Multi-tenant isolation, RBAC, and subscription billing in 4–8 weeks ([SaaS Development](/services/saas-development)).\n• **APIs & Backends**: Resilient Node.js/Python services & REST/GraphQL gateways ([Backend Development](/services/backend-development), [API Development](/services/api-development)).\n• **Data Layer**: Indexed MongoDB, PostgreSQL & Redis caching ([Database Architecture](/services/database-architecture)).`,
      sources: [
        { title: "SaaS Development", url: "/services/saas-development", category: "Services" },
        { title: "Backend Architecture", url: "/services/backend-architecture", category: "Services" },
      ],
      type: "saas_backend",
    };
  }

  // 14. E-Commerce & Marketplace Operations
  if (/\b(ecommerce|e-commerce|shopify|amazon|flipkart|marketplace|cataloging|accounting|reconciliation|seller|advertising|roas)\b/i.test(q)) {
    return {
      reply: hinglish
        ? `Kraviona D2C **E-Commerce Storefronts** aur **Amazon/Flipkart Seller Services** dono provide karta hai:\n\n• **Storefronts**: Fast Next.js & Shopify stores ([E-Commerce Development](/services/ecommerce-development-marketing)).\n• **Marketplace Growth**: [Account Management](/services/account-management), [Product Cataloging](/services/cataloging), [Marketplace PPC Ads](/services/advertising), [Seller Accounting](/services/accounting) & [Seller Training](/services/seller-training).`
        : `Kraviona supports both custom **E-Commerce Storefronts** and **Marketplace Seller Growth**:\n\n• **Storefront Engineering**: High-converting Next.js & Shopify stores ([E-Commerce Dev & Marketing](/services/ecommerce-development-marketing)).\n• **Amazon & Flipkart Services**: [Account Management](/services/account-management), [Cataloging](/services/cataloging), [Marketplace PPC](/services/advertising), [Seller Accounting](/services/accounting), and [Training](/services/seller-training).`,
      sources: [
        { title: "E-Commerce Dev & Marketing", url: "/services/ecommerce-development-marketing", category: "Services" },
        { title: "Marketplace Seller Hub", url: "/services/marketplace-seller", category: "Services" },
      ],
      type: "ecommerce",
    };
  }

  // 15. Pricing & Cost
  if (/\b(price|pricing|cost|charge|charges|rate|rates|fee|fees|kitna kharcha|kitna lagega|budget|paisa|package|packages|how much)\b/i.test(q)) {
    return {
      reply: hinglish
        ? `Kraviona transparent milestone-based pricing offer karta hai (no hidden fees):\n\n• **Starter MVP / Website**: ₹25,000 onwards (2–3 weeks)\n• **Growth Platform / Full-Stack**: ₹75,000 onwards (4–8 weeks)\n• **SEO & Performance Audits**: ₹8,000 – ₹20,000 (1–2 weeks)\n• **AI Chatbot / Automation**: ₹20,000 onwards\n\nPoori details dekhein: [Pricing Page](/pricing) ya free quote ke liye [Contact Karein](/contact).`
        : `Kraviona offers transparent, milestone-based pricing:\n\n• **Starter MVP / Web Build**: From ₹25,000 (2–3 weeks)\n• **Growth Full-Stack / SaaS**: From ₹75,000 (4–8 weeks)\n• **Technical SEO & Speed Fix**: ₹8,000 – ₹20,000\n• **AI Chatbot & Automation**: From ₹20,000\n\nCompare plans on our [Pricing Page](/pricing) or book a free 30-min discovery call on [Contact](/contact).`,
      sources: [
        { title: "Pricing & Packages", url: "/pricing", category: "Pricing" },
        { title: "Request Custom Quote", url: "/contact", category: "Contact" },
      ],
      type: "pricing",
    };
  }

  // 16. Web Development / Website / Mobile App General
  if (/\b(web dev|web development|website|web app|custom software|software development|mobile app|flutter|react native|banwana|banwani)\b/i.test(q)) {
    return {
      reply: hinglish
        ? `Kraviona fast, search-ready **Websites, Web Apps & Custom Software** banata hai:\n\n• **Custom Software & Websites**: Next.js, React, Node.js aur clean architecture ([Custom Software](/services/web-development)).\n• **Interactive Web Apps**: Portals, dashboards & SaaS apps ([Web App Development](/services/web-app-development)).\n• **Timeline & Quote**: Free 30-min call mein scope aur cost confirm karein: [Contact Us](/contact).`
        : `Kraviona builds fast, search-ready **Custom Software & Web Applications**:\n\n• **Custom Software & Websites**: Scalable architecture & Core Web Vitals optimization ([Web Development](/services/web-development)).\n• **Web Applications**: Custom portals, dashboards & interactive apps ([Web App Development](/services/web-app-development)).\n• **Next Step**: Share your requirements on our [Contact Page](/contact) for a clear timeline & quote.`,
      sources: [
        { title: "Custom Software Services", url: "/services/web-development", category: "Services" },
        { title: "Web App Development", url: "/services/web-app-development", category: "Services" },
      ],
      type: "webdev",
    };
  }

  // 17. Contact & Location
  if (/\b(contact|phone|number|email|call|whatsapp|reach|sampark|location|address|where|kahan|office|delhi|noida)\b/i.test(q)) {
    return {
      reply: hinglish
        ? `Aap Kraviona team se seedha connect kar sakte hain:\n\n• **Phone / WhatsApp**: [+91 96085 53167](tel:+919608553167)\n• **Email**: [contact@kraviona.com](mailto:contact@kraviona.com)\n• **Location**: East Delhi, Delhi NCR 110092, India\n• **Online Form**: [Book a Free 30-Min Discovery Call](/contact)`
        : `You can reach Kraviona directly:\n\n• **Phone / WhatsApp**: [+91 96085 53167](tel:+919608553167)\n• **Email**: [contact@kraviona.com](mailto:contact@kraviona.com)\n• **Office**: East Delhi, Delhi NCR 110092, India (serving Delhi NCR, India & global clients)\n• **Online**: [Book a Free Discovery Call](/contact)`,
      sources: [{ title: "Contact Kraviona", url: "/contact", category: "Contact" }],
      type: "contact",
    };
  }

  // 18. Portfolio, Case Studies, Process, Careers
  if (/\b(portfolio|case studies|case study|projects|work|gallery|clients)\b/i.test(q)) {
    return {
      reply: hinglish
        ? `Kraviona ke real projects aur client results yahan dekhein:\n\n• **Case Studies**: Detailed engineering breakdowns — [View Case Studies](/case-studies)\n• **Work Gallery**: Visual showcase — [Browse Gallery](/gallery)`
        : `Explore Kraviona's shipped projects and client outcomes:\n\n• **Case Studies**: Deep-dives on architecture & results — [Case Studies](/case-studies)\n• **Work Gallery**: Visual portfolio — [Work Gallery](/gallery)`,
      sources: [
        { title: "Case Studies", url: "/case-studies", category: "Portfolio" },
        { title: "Work Gallery", url: "/gallery", category: "Portfolio" },
      ],
      type: "portfolio",
    };
  }

  if (/\b(careers|jobs|hiring|apply|internship|naukri)\b/i.test(q)) {
    return {
      reply: hinglish
        ? `Current job openings dekhne ke liye [Careers Page](/careers) visit karein ya apna resume [contact@kraviona.com](mailto:contact@kraviona.com) par bhejein.`
        : `Explore open roles on our [Careers Page](/careers) or send your portfolio/resume to [contact@kraviona.com](mailto:contact@kraviona.com).`,
      sources: [{ title: "Careers at Kraviona", url: "/careers", category: "Careers" }],
      type: "careers",
    };
  }

  // 19. General Services Overview
  if (/\b(service|services|kya karte ho|what do you do|what do you offer|offerings|solutions)\b/i.test(q)) {
    return {
      reply: hinglish
        ? `Kraviona 5 main areas mein services deta hai:\n\n• **Web & Software**: Custom web apps, Next.js, MERN & UI/UX ([Explore](/services/web-development))\n• **AI & Performance**: Workflow automation, chatbots & speed optimization ([Explore](/services/performance-ai))\n• **SaaS & Backend**: Cloud SaaS MVPs, APIs & databases ([Explore](/services/backend-architecture))\n• **E-Commerce**: Storefronts & Amazon/Flipkart growth ([Explore](/services/marketplace-seller))\n• **SEO & Marketing**: Technical SEO, AEO/GEO & digital marketing ([Explore](/services/branding-marketing))`
        : `Kraviona specializes in 5 core areas:\n\n• **Web & Software**: Custom web apps, Next.js, MERN & UI/UX ([Hub](/services/web-development))\n• **AI & Performance**: Workflow automation, chatbots & speed ([Hub](/services/performance-ai))\n• **SaaS & Backend**: SaaS MVPs, APIs & databases ([Hub](/services/backend-architecture))\n• **E-Commerce**: Storefronts & marketplace growth ([Hub](/services/marketplace-seller))\n• **SEO & Marketing**: Technical SEO, AEO/GEO & digital ads ([Hub](/services/branding-marketing))`,
      sources: [
        { title: "All Services", url: "/services", category: "Services" },
        { title: "Pricing", url: "/pricing", category: "Pricing" },
      ],
      type: "services",
    };
  }

  // 20. Context-Aware Fallback (Uses current pageContext if available instead of generic boilerplate)
  const pageTitle = (pageContext?.h1 || pageContext?.title || "").replace(/\s*\|\s*Kraviona.*$/i, "").trim();
  return {
    reply: hinglish
      ? `Main aapko **Kraviona** ki services, pricing, technical stack, ya ${pageTitle ? `**${pageTitle}** page` : "aapke project"} ke baare mein exact detail de sakta hoon.\n\nAap apna specific sawal thoda clear pooch sakte hain (jaise *"Next.js website ka price kya hai?"* ya *"Technical SEO mein kya milega?"*), ya seedha team se baat karein: [Contact Us](/contact) | [+91 96085 53167](tel:+919608553167).`
      : `I can help with specifics on Kraviona's engineering services, pricing, Technical SEO, AI automation, or ${pageTitle ? `questions about **${pageTitle}**` : "your project scope"}.\n\nTry asking something specific like *"What does a MERN web app cost?"* or *"How do you fix Core Web Vitals?"*, or [book a free 30-min call](/contact) with our team.`,
    sources: [
      ...(pageContext?.url ? [{ title: pageTitle || "Current Page", url: pageContext.url, category: "Page" }] : []),
      { title: "All Services", url: "/services", category: "Services" },
      { title: "Contact Us", url: "/contact", category: "Contact" },
    ],
    type: "fallback",
  };
};
