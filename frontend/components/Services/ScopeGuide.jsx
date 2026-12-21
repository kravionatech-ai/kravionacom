import Link from "next/link";

const guides = {
  "mern-stack-development": {
    fit: "Product teams replacing a spreadsheet with a shared application",
    check: "Create a record in React, save it through Express and reopen it from MongoDB under a second role.",
    extra: "historical data cleanup",
  },
  "full-stack-development": {
    fit: "Founders coordinating separate interface and backend work",
    check: "Follow a submitted form from browser validation through storage to the confirmation screen.",
    extra: "native mobile apps",
  },
  "react-development": {
    fit: "Teams maintaining screens with inconsistent state",
    check: "Check that an edited item stays selected after a filter changes and that a failed save preserves input.",
    extra: "replacement of the existing API",
  },
  "nodejs-development": {
    fit: "Teams whose requests stall during background work",
    check: "Submit a job twice and verify that the worker produces one result and reports failures.",
    extra: "managed queue subscriptions",
  },
  "backend-development": {
    fit: "Product owners needing reliable access rules",
    check: "Request the same record as its owner and as an unrelated account. Compare the responses.",
    extra: "customer-facing screen design",
  },
  "api-development": {
    fit: "Integration teams moving records between systems",
    check: "Send a valid request, a duplicate and an incomplete payload. Compare each response with the contract.",
    extra: "changes to a third-party system",
  },
  "database-architecture": {
    fit: "Teams struggling with slow reads or inconsistent records",
    check: "Run the busiest query on representative sample data and compare its query plan before and after indexing.",
    extra: "production data migration",
  },
  "saas-development": {
    fit: "Founders building a subscription product for multiple organisations",
    check: "Switch between two test organisations and verify that members, invoices and settings stay separate.",
    extra: "ongoing billing operations",
  },
  "technical-seo": {
    fit: "Site owners whose important pages are missing from search",
    check: "Compare one affected URL with its rendered canonical, internal links and sitemap entry. Document where they disagree.",
    extra: "writing new articles",
  },
  "web-performance-optimization": {
    fit: "Teams investigating slow pages or shifting layouts",
    check: "Repeat the same mobile journey before and after a change, keeping the connection and test device fixed.",
    extra: "hosting upgrades",
  },
  "ai-automation": {
    fit: "Operations teams copying records between tools",
    check: "Send a duplicate lead and a lead without an email address through the workflow. Check the exception queue.",
    extra: "model usage fees",
  },
  "ai-chatbot-development": {
    fit: "Support teams answering recurring questions from approved documents",
    check: "Ask a question the documents cannot answer and verify that the assistant routes it to a person.",
    extra: "writing the knowledge base",
  },
  "digital-marketing": {
    fit: "Businesses unable to attribute enquiries to campaigns",
    check: "Trace a test enquiry back to its campaign and make sure a reload does not count another conversion.",
    extra: "media spend",
  },
  "social-media-marketing": {
    fit: "Teams coordinating content across social channels",
    check: "Take one proposed post through drafting, brand review, scheduling and measurement.",
    extra: "paid promotion",
  },
  "email-marketing": {
    fit: "Teams managing newsletters or follow-up sequences",
    check: "Use test addresses to check that an unsubscribed recipient stays excluded when a list is imported again.",
    extra: "mail platform charges",
  },
  "brand-identity": {
    fit: "Founders seeing inconsistent visual treatment across channels",
    check: "Compare the logo at favicon size and on a proposal, then check the colours against both backgrounds.",
    extra: "printing and trademark registration",
  },
  "ecommerce-development-marketing": {
    fit: "Retailers losing customers between product selection and checkout",
    check: "Choose a variant, change its quantity and simulate a declined payment without creating a paid order.",
    extra: "fulfilment and shipping",
  },
  "account-management": {
    fit: "Marketplace sellers handling recurring account issues",
    check: "Trace an unresolved listing problem from notification to owner, response and follow-up.",
    extra: "platform penalties",
  },
  "cataloging": {
    fit: "Sellers fixing mismatched product variations",
    check: "Compare a parent listing with its colour and size variants, including SKU, image and stock fields.",
    extra: "product photography",
  },
  "accounting": {
    fit: "Sellers reconciling orders and payouts",
    check: "Match a returned order to the settlement statement and separate fees, adjustments and the refund.",
    extra: "statutory filings",
  },
  "advertising": {
    fit: "Sellers comparing ad spend with order value",
    check: "Separate paid orders from organic orders before reviewing the margin on a promoted item.",
    extra: "the advertising budget",
  },
  "seller-training": {
    fit: "New marketplace operators learning daily tasks",
    check: "Ask a trainee to correct a sample listing and explain how to spot the same issue next time.",
    extra: "ongoing account management",
  },
  "ui-ux-design": {
    fit: "Product teams whose users abandon a multi-step task",
    check: "Walk through the prototype with a keyboard and check what happens when a required field is missed.",
    extra: "production frontend engineering",
  },
  "web-app-development": {
    fit: "Teams moving a manual approval process online",
    check: "Submit, reject and resubmit one request. Confirm that each participant sees the right status.",
    extra: "offline mobile synchronisation",
  },
  "nextjs-development": {
    fit: "Publishers and product teams balancing page speed with fresh content",
    check: "Change a published title and compare the rendered heading, metadata and cached page after revalidation.",
    extra: "editorial production",
  },
  "web-development": {
    fit: "Founders deciding between a new application and improvements to an existing interface",
    check: "Map a customer task to its screen, API and stored data. Choose the service that owns the failing step.",
    extra: "unrelated platform rewrites",
  },
  "performance-ai": {
    fit: "Teams investigating slow experiences or repeated manual decisions",
    check: "Separate the time spent waiting for a page from time spent processing the request manually.",
    extra: "vendor subscriptions",
  },
  "backend-architecture": {
    fit: "Teams connecting services and shared data",
    check: "Draw the path of one record across systems and identify where it can be lost or duplicated.",
    extra: "third-party infrastructure fees",
  },
  "marketplace-seller": {
    fit: "Sellers diagnosing listing, promotion or payout issues",
    check: "Follow one SKU from its catalogue entry to the settlement report and identify the first mismatch.",
    extra: "marketplace fees",
  },
  "branding-marketing": {
    fit: "Teams deciding which channel or brand asset needs attention",
    check: "Trace one enquiry back to the message and channel that prompted it before choosing the next campaign.",
    extra: "advertising spend",
  },
};

export function scopeQuestions(slug, faqs = []) {
  const guide = guides[slug];
  const specific = faqs.filter(({ question, answer }) =>
    question && answer && !/100%|guarantee/i.test(question) && !/\d|%|₹|guarantee|zero |always|daily|monthly|weekly|within|unlimited|we (?:will|provide|deliver|include|offer)/i.test(answer)
  );
  if (!guide) return specific.slice(0, 6);
  const questions = [
    { question: "What should I agree before setting a deadline?", answer: "Identify who can provide access and who can approve the result. Record those dependencies alongside the proposed delivery date." },
    { question: "How should I compare two proposals?", answer: "Check whether both include " + guide.extra + ". Compare one-off work and recurring costs separately." },
    { question: "What can I share without exposing customer information?", answer: "Use fictional records or a redacted screenshot. Preserve the sequence of events and remove contact details, credentials and private identifiers." },
    { question: "What makes a useful acceptance test?", answer: guide.check + " Write down what should happen, who checks it and how to report a mismatch." },
  ];
  return [...specific.slice(0, 4), ...questions].slice(0, Math.max(4, Math.min(6, specific.length + 2)));
}

export default function ScopeGuide({ slug, hub = false }) {
  const guide = guides[slug];
  if (!guide) return null;
  return (
    <section className="border-b border-primary/15 bg-white py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="mb-5 text-2xl font-bold">Project scope at a glance</h2>
        <dl className="grid gap-6 md:grid-cols-3">
          <div><dt className="font-bold text-primary">Best fit</dt><dd className="mt-2">{guide.fit}.</dd></div>
          <div><dt className="font-bold text-primary">Example acceptance check</dt><dd className="mt-2">{guide.check}</dd></div>
          <div><dt className="font-bold text-primary">Scope to confirm</dt><dd className="mt-2">Do not assume the quote covers {guide.extra}. Ask for a separate line in the proposal if you need it.</dd></div>
        </dl>
        {hub && scopeQuestions(slug).map(({ question, answer }) => (
          <details key={question} className="mt-4"><summary className="cursor-pointer font-bold">{question}</summary><p>{answer}</p></details>
        ))}
        <p className="mt-6 text-sm">Based in East Delhi, India. Compare <Link className="underline text-primary" href="/pricing">pricing options</Link> or <Link className="underline text-primary" href="/contact">discuss the scope and timeline</Link>.</p>
      </div>
    </section>
  );
}
