# Kraviona website review | 21 December 2026

## Decision

Review branch only. Do not request AdSense review yet. The empty interview page, repeated sales copy and unsupported claims are hypotheses about reader value. Google has not identified the affected URLs. A passing software build does not establish editorial accuracy or AdSense eligibility.

The owner identified fix/adsense-low-value-content at 8dcbb15 as production, built 20 December at 15:17 UTC with BUILD_ID CHYvuhFj1VPATM8UbrNVe. That is the reported baseline, not a newly checked rollback point. No SSH, deployment, server backup, restart or rollback. No changes to ads, analytics or hosting settings. Deployment requires an exact tested SHA and separate approval.

## Evidence and limitations

The inventory uses the 8dcbb15 public route tree, serviceData.js, lib/sitemapData.js and backend/scripts/complete_audit_master.json. The old export has 74 records including 3 drafts. Nine published slugs are absent from current sitemaps and four current articles are absent from the published snapshot. The export is not authoritative. The five public www sitemap files and rendered pages supplied current records. No database edits or direct access to other hosts.

| Sitemap | Expected | Found | Baseline HTTP and markup reviewed |
|---|---:|---:|---:|
| Pages | 18 | 18 | 18 |
| Services | 30 | 30 | 30 |
| Blog | 49 | 49 | 49 |
| News on www | 17 | 17 | 17 |
| Categories | 10 | 10 | 10 |
| Total | 124 | 124 | 124 |

Found 124, automated review 124, blocked fetches 0 after identifying the owner audit client, untested baseline HTML 0. Initial curl requests were denied. Do not infer search crawler failure. These are sitemap counts. Utility routes such as /card and /search and dynamic career and gallery paths are not additional sitemap entries. No post-deploy pages tested. Full editorial clearance remains open on all 66 articles. Service terms are pending on 30 URLs. These counts describe separate checks.

inventory.csv describes the baseline. Unique words are approximate tokens from distinct text blocks seen on only one page after removing navigation, footer, scripts and sidebars. Articles use the rich content container. The count excludes repeated passages and can include page-specific controls. Shared blocks over 80 characters trigger the overlap flag. Similar ideas phrased differently require editorial review. The source column lists external body links, not verified citations. Dates are observed sitemap values, including possible old defaults. All 66 pages displayed Amar Kumar near the heading. This does not establish authorship.

Quality is a triage hypothesis, not Google's scoring. One means empty extracted body, two a metadata, evidence or risk flag, three recurring long passages, four no flagged issue. Five is reserved for manual verification and was not assigned. See CHANGES.md for affected files and before/after details.

## Findings checked against 8dcbb15

| Finding | Evidence |
|---|---|
| Service boilerplate | No exact sprint velocity, overlap or IP transfer phrases in rendered service bodies. OpenAPI appeared only on API, backend architecture and Node.js pages. All 25 detail pages repeated the production code panel, including seller operations. Removed the shared panel. |
| OG image | Wrong fallback confirmed on marketplace-seller, branding-marketing, performance-ai and backend-architecture. Accounting and seller-training used the brand image on the observed site. Fixed fallback and kept the web hub image. |
| Gallery | The public image had descriptive search/navigation text. No unfinished upload instruction observed. Withheld unapproved screenshot. |
| Excerpts | The malformed December date and cut-off word were present on the blog. Cards now prefer a complete sentence. |
| Proof | The verified-results heading and fallback year were present. Removed both. |
| Claims | Response guarantees and performance promises remained. The live accounting answer was softer than the local zero-notices fallback. Removed that fallback. |
| Privacy | Optional AdSense cookies, Google partner link and contact privacy link already existed. GTM and children still need legal approval. |
| Home | Already had audience and delivery prose. Six descriptions plus featured services remained. Reduced the first block to three links. |
| Categories | Web performance displayed zero while its page had a guide. The fallback now links to the category without a false count. |
| Metadata | Each baseline URL had one H1 and one matching canonical. No duplicate titles or descriptions detected. JSON-LD parsed without syntax errors. Semantic agreement with every CMS record remains unverified. |

## Remaining decisions and evidence

- NEEDS-FACT — FACTS.md lines 3–11 and worksheet. Confirm public contact methods, hours, service scope, delivery, prices, support, ownership and any case-study permissions. Blank fields convey no approval. Pricing offers, timelines and role claims have been withheld. The case-study URL still contains the original project name and other indexed copies may exist.
- NEEDS-FACT — frontend/app/(public)/[category]/[slug]/page.jsx line 65. Confirm the author for each post and supply editor names and affected URLs for the requested AI disclosure. Existing CMS bylines remain. No first-hand claims were added.
- The baseline scan found 237 passages involving figures or currency across 42 articles. [CLAIMS.csv](CLAIMS.csv) records each decision, original block fingerprint, revision and applicable primary reference. In 38 passages the revision uses a source-qualified figure. In 199 the figure was removed. A passage may contain several claims. Related tables, FAQs and previews were also checked. These changes apply to the public frontend only. Changed CMS blocks need a new review. The scan does not establish all event dates, translations or broader editorial originality.
- NEEDS-DECISION — Rework or retain the healthcare, personal finance and tokenised assets articles flagged in inventory.csv. The scope links refer to WHO, RBI and BIS background only. Manually review the Hinglish topic /ai-news/vibe-coding-kya-hai-2026-guide-india and check the AI acquisition, price and model-release reports against original announcements.
- NEEDS-DECISION — Review CHECKS.md and reconcile the existing PDF and HTML policies. Confirm the privacy contact at frontend/app/(public)/privacy-policy/page.jsx around line 220. Verify the Tag Manager container and any advertising consent integration before enabling any ads. No ad loading or publisher ID changes.
- NEEDS-ASSET — Optional individual service images for non-web services, licensed media and approved project screenshots. The existing brand image is the fallback. The Drive assets folder is empty.

## Local verification

The test workspace uses a tracked source export without environment files or the three untracked helpers. Local dependencies were installed with npm ci --no-audit --no-fund. The build uses the package build and postbuild scripts with a loopback backend. Standalone tests run against disposable local test data. The live CMS was not copied. The first build returned 84 static outputs, 46 unique public canonical checks and eight canonical utility cases. Backend lint passed and 24 tests passed. The final verification record is reported separately against the branch tip.

The local tests check Googlebot and Mediapartners-Google request classification. Public body links outside the sitemap included an existing PDF (200), two legacy MERN links (308) and an email-protection path. These observations do not establish that every external link or final destination works.

**Devil's Advocate** — A cleaner template can still surround a dated or unsupported article, so the editorial evidence gap remains a reason to defer review.
Verification before the contact FAQ and final category edits passed frontend lint and types, 7 editorial tests, 3 readiness tests, 24 backend tests, production build with 84 outputs, SEO suite and standalone tests. Test only the final SHA for release.
