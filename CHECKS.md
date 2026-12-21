# www.kraviona.com publication checks

Scope is the review branch. PASS refers to the check described, not regulatory compliance. Evidence paths are relative to frontend. Google has not identified a specific cause.

| # | Check | Status | Evidence and remaining work |
|---|---|---|---|
|01|Privacy|FAIL|app/(public)/privacy-policy/page.jsx covers advertising but omits the conditional Tag Manager path and a child-data process.|
|02|Terms|FAIL|app/(public)/terms/page.jsx lines 145 and 200 disagree on advance payments.|
|03|Refunds|FAIL|The cancellation clause lacks the non-delivery exception in the payment section. Draft below needs sign-off.|
|04|Cookies|NOT VERIFIED|Privacy section 4 describes optional cookies. Storage duration, vendor list and actual container contents need an operational check.|
|05|Consent controls|PASS|components/Cookies/CookieConsentBanner.jsx offers Only Essential, Accept All and separate preferences. scripts/test-editorial.mjs checks that advertising requires affirmative consent.|
|06|Data collection|NOT VERIFIED|components/Contact/ContactFormDetails.jsx labels phone optional and warns against sensitive input. Retention and collection across all forms remain open.|
|07|SDKs and trackers|NOT VERIFIED|components/ThirdPartyScripts.jsx gates GTM or GA and Clarity on analytics, Meta on advertising and SWG on functional. Container tags and production traffic were not inspected.|
|08|Dark patterns|NOT VERIFIED|The first consent panel supports rejection. Acceptance has stronger visual emphasis. No full journey review.|
|09|Hidden fees|NOT VERIFIED|Pricing now asks buyers to separate recurring fees and taxes. Contracts and invoices were not available.|
|10|Fake reviews|NOT VERIFIED|No testimonial evidence supplied. A project description is not a customer endorsement. CMS review permissions need verification.|
|11|Unsupported claims|FAIL|All 237 flagged passages on 42 URLs were revised in the frontend. See CLAIMS.csv. Broader verification of results, time claims and event chronology remains open.|
|12|Image alternatives|NOT VERIFIED|Gallery project alt described the directory in the baseline. Decorative fallback has empty alt. User-uploaded images need individual inspection.|
|13|Contrast|NOT VERIFIED|No full WCAG AA test. Check warm accent text on white including components/Blog/CategoryDiscovery.jsx.|
|14|Keyboard and focus|NOT VERIFIED|Consent choices use real buttons. Test modal focus, navigation order and keyboard escape across breakpoints.|
|15|Business details|FAIL|Conflicting hours removed from contact, footer and schema. Contact methods, named legal officer and service commitments still require confirmation.|
|16|Children|FAIL|No explicit child-data handling section in the privacy page. Confirm handling before publishing the draft.|
|17|Email unsubscribe|NOT VERIFIED|BlogPushSubscribe.jsx handles browser push only. No marketing email sample or suppression test supplied.|
|18|Image and font licences|NOT VERIFIED|No grant covering all deployed media supplied. Named project screenshot withheld.|
|19|Deletion path|PASS|Privacy section on rights provides an email route for deletion with form and approximate date. Processing of a real request was not tested.|

## DRAFT FOR LEGAL REVIEW

Prepared 21 December 2026. These proposals are unpublished. Confirm the legal entity, privacy contact, chosen retention periods, actual tags and contracting terms. Set the effective date only on adoption.

### Privacy and children

We use the information you submit to answer your enquiry. Please leave out passwords and information about other people. To ask for access, correction or deletion, use the contact address in this policy and identify the form and approximate date. Our business enquiry forms are intended for adults. If you believe a child has submitted information, contact us so we can investigate and arrange appropriate removal. Do not send a child's documents with the initial request.

### Cookies and advertising

You can choose only essential storage or select optional categories. We store your preferences on this device. If you allow analytics, we may use Google Analytics directly or through Google Tag Manager. A container can load other tags. Each optional tag must follow the permission for its purpose. If advertising is introduced, Google AdSense and partners may use cookies and similar identifiers to measure and serve ads, including personalised ads where permitted. See [Google partner data use](https://policies.google.com/technologies/partner-sites) and [publisher disclosure guidance](https://support.google.com/adsense/answer/1348695?hl=en). Revisit preferences to change future choices. Confirm the settings entry point and vendor details before adoption.

### Terms, cancellations and advances

Use the same rule in both payment and termination sections. On cancellation, account for work completed and credit advances against amounts due. When work has started, the advance is ordinarily non-refundable, subject to the agreed scope, any failure to deliver that scope and applicable law. Provide an itemised statement identifying any balance due or refund. Confirm how unearned advances, termination before work begins and refund timing should be handled before adopting this wording.
