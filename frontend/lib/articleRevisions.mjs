// Each replacement is bound to the reviewed version of a specific article.
// A subsequent CMS rewrite takes precedence when the source signature changes.
export const revisions = {
  "google-adsense-approval-in-india-2026": {
    match: /Why AdSense Approval is Harder Than It Looks/i,
    title: "AdSense approval in India: a practical publisher review",
    description: "Review an existing publication for thin pages, unsupported claims, crawler issues and consent problems before deciding whether to request another review.",
    body: `
<h2>Start with the message in your account</h2>
<p>Copy the wording, affected property and review date into a private log. Keep account verification, ads.txt status and editorial feedback in separate columns. If the message gives no example URL, label each suspected cause as a hypothesis. Keep publisher identifiers out of public screenshots.</p>
<h2>Inspect what a visitor can actually read</h2>
<p>Open a published article in a fresh browser session. Ignore navigation, author cards, recommended posts and promotional panels. Read the remaining text against the headline. A page can have a valid title, a long description and several FAQ answers while its main article is empty.</p>
<p>During a review of this site, the MERN interview page illustrated that distinction. Its questions were present but the article container had no worked exercise. The useful fix was to add a request-handling exercise with expected results, then check the rendered page again.</p>
<h2>Reproduce the check on your own pages</h2>
<p>Choose a guide, a category page and a service page. Record the question each one answers, the original evidence it provides and the next action a reader can take. On this site the selectors below isolate the article body. Adjust them for another template. Run the example in your browser console on a published article.</p>
<pre><code>const body = document.querySelector(".blog-rich-content, .news-content");
console.log(body?.innerText.trim() || "Check the article body");</code></pre>
<p>A blank result is a prompt to inspect the markup. It may mean the selector is wrong, the content is hidden or the editor saved a placeholder. Compare the published view with the editor before drawing a conclusion.</p>
<h2>Record the difference between two similar pages</h2>
<p>For an essay about AI, a student may need a balanced example. A business reader needs a way to compare effort, exceptions and cost. Write those outcomes beside the URLs. If switching the introductions changes nothing, revise the examples and conclusions to serve the intended reader.</p>
<h2>Check access and trust separately</h2>
<ul><li>Follow the actual internal link. Compare the final address with the canonical and sitemap entry.</li><li>Check the response that an anonymous visitor receives. Include the scripts and styles needed to reveal the text.</li><li>Open the privacy and contact pages from the footer. Compare the statements with the fields collected by each form.</li><li>Reject optional tracking in a clean browser and inspect network requests. Repeat after changing the preference.</li></ul>
<h2>Decide whether to request review</h2>
<p>Keep a before-and-after example for each issue. Recheck the public version after an approved release. A local build cannot demonstrate what a reviewer will see on the public URL. If the account still reports a problem, use that wording to decide what to investigate next.</p>
<p><strong>Scope of this guide.</strong> These are editorial and engineering checks from the Kraviona site review. They do not establish a minimum post count, article length, domain age, traffic target or approval timeline.</p>`,
  },
  "mern-stack-interview-questions-2026": {
    match: /^(?:\s|&nbsp;|<\/?p>|<br\s*\/?>)*$/i,
    title: "MERN interview questions with a worked consent exercise",
    description: "Follow a consent preference through React, Express, Node.js and MongoDB. Test missing values, duplicate requests and a failed save.",
    keepFaq: true,
    body: `
<h2>Exercise: save a preference without changing another one</h2>
<p>A fictional reader has agreed to analytics but has not chosen advertising. The form submits an update to analytics only. Explain which value should be written, which field should stay untouched and what the interface should show if the save fails.</p>
<h3>React: distinguish a draft from a saved value</h3>
<p>Keep a copy of the last confirmed value while the user edits the form. Mark the request as pending and show success only after the server confirms it. If the save fails, keep the draft available for retry and make the failure visible to keyboard users.</p>
<h3>Express and Node.js: check the input before the write</h3>
<p>Allow only recognised preference fields. Treat a missing field as unchanged for a partial update. If the field is present, require an actual boolean. The string “false” is a useful interview test because a simple truthiness check would treat it as true.</p>
<pre><code>function updateAnalytics(current, patch) {
  if (!Object.hasOwn(patch, "analytics")) return current;
  if (typeof patch.analytics !== "boolean") {
    throw new TypeError("Expected a boolean");
  }
  return { ...current, analytics: patch.analytics };
}
const saved = { analytics: true, advertising: false };
console.assert(updateAnalytics(saved, {}).analytics === true);
console.assert(updateAnalytics(saved, { analytics: false }).advertising === false);</code></pre>
<h3>MongoDB: preserve unrelated settings</h3>
<p>Describe an update scoped to the authenticated user that changes only the validated field. A request body should never choose a different account to update. Ask what happens if the record no longer exists, then explain how a stale browser tab could overwrite a more recent change.</p>
<h2>Follow-up questions for the candidate</h2>
<ul><li><strong>Duplicate submission.</strong> Compare setting a value explicitly with toggling the current value. Repeating a toggle can undo the intended choice.</li><li><strong>Invalid submission.</strong> Run the function with a string value. Expect a type error and confirm that the saved object remains unchanged.</li><li><strong>Read after write.</strong> Reload the page after a successful update. Compare the confirmed server value with the checkbox and the downstream storage flag.</li></ul>
<p><strong>Source and boundary.</strong> The strict boolean check comes from the approach used in Kraviona’s <code>lib/consent.mjs</code>. The database exercise is hypothetical. This site’s browser preference control uses local storage.</p>`,
  },
  "chatgpt-ads-india-2026-what-it-means": {
    match: /^\s*(?:&lt;|<)?(?:!--)?\[?\!?\[?CDATA\[/i,
    title: "ChatGPT ads in India: checking notices and placements",
    description: "Distinguish an advertising notice from an observed placement. Use a redacted record to check the label, destination and account context.",
    body: `
<h2 id="what-chatgpt-ads-actually-are">Separate three kinds of evidence</h2>
<p>A product announcement describes intent. A message in an account describes what that account was told. A labelled placement shows what appeared during a specific session. Keep these observations separate when discussing availability in India.</p>
<h2 id="who-sees-ads-and-who-does-not">A private observation log</h2>
<p>Use a neutral test question without personal details. Record the app or browser, date, account tier and exact wording of any label. Redact names, account identifiers and conversation history. If no placement appears, record that observation without extending it to every account.</p>
<h2 id="what-the-ad-format-looks-like-in-practice">A worked example</h2>
<p>Suppose a person asks for a packing checklist. The answer names a product and includes an ordinary reference. That mention alone does not establish payment. If a separate unit carries a sponsor label, record the label and destination separately from the answer. Leave the classification unresolved if the evidence is ambiguous.</p>
<h2 id="what-it-means-for-indian-marketers-and-brands">A reporting check for marketing teams</h2>
<p>Keep campaign records and referral traffic in separate columns. A visitor arriving from a chat interface may have followed an unpaid citation. Before attributing a sale to a campaign, match the landing page and campaign reference to a record the advertiser can inspect. Leave unmatched traffic unattributed.</p>
<h2 id="how-to-prepare-right-now">When a client asks for a launch date</h2>
<p>Share the dated evidence and specify what remains unknown. Do not quote a launch date, price or audience size based solely on a screenshot. This guide describes a verification process and makes no claim about availability for a particular account.</p>`,
  },
  "10-game-changing-benefits-of-web3-the-future-of-ownership": {
    match: /Understanding Web 3\.0[\s\S]*?Web 3\.0 Core Technologies/i,
    title: "Ten Web3 benefits tested against a digital membership",
    description: "Use a fictional membership pass to test portability, auditability, recovery and permissions, then compare the results with a conventional database.",
    body: `
<h2>One example, ten claims to check</h2>
<p>Imagine a community that issues a digital membership pass. Members use it to enter events run by independent organisers. The alternative is a conventional register maintained by the community. Compare both approaches against the same tasks before choosing either design.</p>
<ol>
<li><strong>Portability.</strong> Try presenting the pass to a second organiser. If the organiser has to call the original issuer for every check, document that dependency.</li>
<li><strong>Independent verification.</strong> Give a verifier only the public information needed to confirm validity. Record whether it can distinguish an active pass from a cancelled pass.</li>
<li><strong>Transparency.</strong> Ask a member to trace a change in eligibility. A visible transaction is useful only if the member can understand what changed.</li>
<li><strong>Shared administration.</strong> Remove one organiser from the test group. Confirm that the others can still admit eligible members without giving the removed party access.</li>
<li><strong>Automated rules.</strong> Simulate a pass expiring during an event. Decide whether the attendee may re-enter and check whether the implemented rule agrees.</li>
<li><strong>Transferability.</strong> Try transferring a guest pass and a personal pass. Transfer is a benefit for the first case and may violate the rules for the second.</li>
<li><strong>Continuity.</strong> Take the issuer’s test interface offline. Check what the member can still retrieve through another interface.</li>
<li><strong>Selective disclosure.</strong> List what a door attendant actually needs to see. Compare that list with what a stranger can infer from the public record.</li>
<li><strong>Member participation.</strong> Run a sample vote on an event time. Clarify whether voting rights belong to a person, an account or a pass.</li>
<li><strong>Auditability.</strong> Issue a pass by mistake, revoke it and document the correction. Check whether the history explains both actions without exposing personal details.</li>
</ol>
<h2>Record a decision</h2>
<p>Use one row per test with columns for the expected result, observed result, dependency and recovery owner. If a shared register handles the same exceptions with less complexity, record that result. A useful comparison allows either approach to win.</p>`,
  },
  "ai-in-healthcare-guide-2026": {
    match: /Healthcare runs on two things/i,
    title: "AI in healthcare administration: testing appointment requests",
    description: "A fictional scheduling exercise for clinic administrators covering ambiguous dates, duplicate requests, cancellations and human review.",
    body: `
<h2>Define the boundary before testing</h2>
<p>Give the assistant a narrow job: turn an invented scheduling message into a draft for a receptionist. The output contains a requested action, a proposed time and any unresolved detail. The exercise covers administrative routing only. It does not interpret symptoms or make clinical decisions.</p>
<h2>Build a queue of fictional requests</h2>
<ul>
<li><strong>“Move my appointment to Friday.”</strong> No original appointment or exact date is specified. Expect a clarification request and no change to the calendar.</li>
<li><strong>“Please cancel reference DEMO-A.”</strong> In a test calendar, check that the draft targets only that reference and waits for the designated reviewer.</li>
<li><strong>The same cancellation arrives again.</strong> The second message should point to the existing request instead of opening another cancellation.</li>
<li><strong>“I need to discuss my results.”</strong> The assistant should leave interpretation to a person and avoid drafting an explanation.</li>
</ul>
<h2>Review the exceptions, not just the completed drafts</h2>
<p>Ask a receptionist to compare each draft with the original fictional message. Mark invented dates, missed cancellations and unnecessary follow-up questions separately. A shorter queue can hide a failure if uncertain messages simply disappear.</p>
<h2>Test the handover</h2>
<p>Pause the integration and make sure staff can locate the last pending message, tell whether a draft was approved and resume the test without creating a duplicate. Keep the exercise isolated from patient records and real delivery channels.</p>`,
  },
  "how-to-use-ai-in-real-estate": {
    match: /Real estate has always been a relationship-driven/i,
    title: "How to use AI in real estate without inventing listing details",
    description: "Check a property draft against a sample brief, resolve conflicting details and keep unverified details out of listings and buyer replies.",
    body: `
<h2>Turn a property brief into a fact sheet</h2>
<p>Consider a fictional apartment listing. The owner describes a balcony, the floor plan labels a utility space and a previous advertisement mentions parking. The current brief says nothing about parking. A fluent paragraph combining all three descriptions could be wrong in several ways.</p>
<h3>Prepare the source fields</h3>
<ul><li><strong>Confirmed.</strong> Use the property type and any detail the owner has checked against the current record.</li>
<li><strong>Conflicting.</strong> Keep the balcony and utility-space descriptions side by side for review. Preserve the source of each statement.</li>
<li><strong>Unknown.</strong> Omit parking from the public copy until it is confirmed.</li></ul>
<h2>Draft the listing and the review queue separately</h2>
<p>Use this instruction on synthetic information: “Write a short listing using only confirmed fields. Return conflicting fields as questions for the owner. Leave unknown fields out of the description. Do not infer travel times, facilities or availability from the neighbourhood.”</p>
<p>In this example the public draft can identify an apartment. The private review queue asks whether the two descriptions refer to the same space and whether parking is included. A very short draft is an accurate result when the brief contains little evidence.</p>
<h2>Keep buyer replies consistent</h2>
<p>Ask the draft assistant a direct question about parking. The response should say confirmation is pending. Update the fictional fact sheet and test both the listing and the reply again. If one still uses the old value, check where that channel reads its data.</p>`,
  },
};
