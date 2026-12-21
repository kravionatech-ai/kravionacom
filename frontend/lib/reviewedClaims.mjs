import { createHash } from "node:crypto";
import { htmlToDOM } from "html-react-parser";
import { corrections } from "./claimCorrections.mjs";

// Match only the reviewed markup, including its original links. A subsequent
// CMS edit to the block supersedes this correction, even at the same URL.
export function blockKey(markup) {
  return createHash("sha256").update(markup.replace(/\r\n/g, "\n")).digest("hex");
}

export function reviewBlocks(html) {
  const body = html.replace(/^\s*<!\[CDATA\[([\s\S]*)\]\]>\s*$/, "$1");
  const nodes = htmlToDOM(body, { withStartIndices: true, withEndIndices: true });
  const blocks = [];
  function walk(node) {
    if (node.type !== "tag") return;
    if (/^(?:p|li|td|th|h[1-6]|blockquote|figure|table|figcaption|tr)$/.test(node.name)) {
      const start = node.startIndex;
      const end = node.endIndex + 1;
      const raw = body.slice(start, end);
      blocks.push({ start, end, raw, key: blockKey(raw), node });
    }
    node.children.forEach(walk);
  }
  nodes.forEach(walk);
  return { body, blocks };
}

export function applyClaimReview(slug, html) {
  const rules = Object.hasOwn(corrections, slug) && corrections[slug];
  if (!rules || !html) return html;
  const { body, blocks } = reviewBlocks(html);
  const edits = new Map(rules);
  let output = "";
  let cursor = 0;
  for (const { key, start, end } of blocks) {
    if (start < cursor || !edits.has(key)) continue;
    output += body.slice(cursor, start) + edits.get(key);
    cursor = end;
  }
  return cursor ? output + body.slice(cursor) : html;
}

// Exclude only superseded FAQ pairs, from both the visible list and its schema.
const retiredFaqs = new Set([
  "6269fbc1361198d760cfbeb70362398c94603d8e68dd044d94bf95c19e053490",
  "817f5bd9aa2f51ac1c618c1233d9f0187883220a7fe04f444ab018a24e1e430f",
  "ea4673c3388896d882b5a677ce0480460ac9b382704ae87bb4a1bbd8366535c6",
  "c5b05de0a9ee43b9b5396683bf35da80a3b5fcabb88d3575f1df4f16e377a35b",
  "df102d63095e76f6ce86e83855c44af3a48c3dd0a8f5aba3744190a7999291f8",
  "add9a09d97405424c81e953f24ce57481511223ca1ce1c1689a0e603c8ca16eb",
  "29baf49ce816ef8ef08c3e88211e979b735cb0e790570cb9bbaabcea016c8a11",
  "6278de89080704aeccfa0325ffb149df829c56dd6723fc6b3b14970222fe8efd",
  "82afa9aa2c1b389150396b07bfc9b6053e7268d88ee5660142454e5648f3e955",
  "dd9a9b0d779bdc510318043318ec4488b3459f60ae83aaf0440c5e0b41ff0341",
  "17ea24126a744fc6c78fe5a56cc64bb5533455e33c38567f8ec271b9d63fda30",
  "03da8fcb20dc47838a61c0d3b18bbed0afb247ef20769683f11a5bdafe2a372f",
  "06502b6be3cd6f2a345c575c84dae6855c2524fde4147111fbdb9b281c44f70a",
  "01cb79e6e73e0c21711711a4720ea247786616d909b275025af5b1d9ef7b93bc",
  "fd523e879b536b7a459705d9517c9d0394830c8099c01cc9965d2b96c6db878b",
  "7a39e148aebe2550e3684119358a01fb3ea31ae406612ce71637f2dcd77cce04",
  "12cf74e576aba9cf33ad5b7585c009ea27685cf80831e1ac4ca38bf75e1c7556",
  "d5a6c295ac58a40bf2a7c294057389e3944956b44a6c4efba216d931be42d093",
  "753ff9b3ea9feca6286c4a5fd4408539314faa7b59ce1b44532089b7aad9fe06",
  "3b93f6eb2bba132d2266595bbb18626f862c42dec4cd92c0899d90b5762ae3a9",
  "00b8bff4edb485f16c3aa25aef77b60edcad81dee3f853885565b43cf3b61cbf",
  "42667d3ff3a4786c93485f6e3b373490ad23da241843dcf59e2f1f1818a9ebac",
  "421b9c5e4265c4bc0bfc7d650d9c286af012c575099c7793c7f8ced0e3374700",
  "bc1664f991d489be088b451b5f8b96e59d7d0790af625795610ecf00ee0c3b6e",
  "cc1899d3a65283e6fab9423baa014fdf052d57305b75026ee18133897cfc8a58",
  "f717a34c277b68fc511b7b6e417d020d45e915c8aafce981c8e28b44ea7ec7c8",
  "4d9fbc4b2c470fb4628cb3df87373f8c7435cd4670c94dac793785ee21beb847",
  "39a88fe673d535fa92f8a380bd7e6aea606cc6152ff1cfeb03dd0b1c390594d3",
  "fccf48b7170de7c036511a0dbf532d8d9efe9f9aad4d33dda62ffc24338b2648",
  "7792d1ae2348f1168d86936a4a657a6b4ad760e381f13c51996ee066034cc085",
  "b34e81cf19fcb18319ef90e700ff29f9c78fcc796e0eb30941a95e1437ca8e70",
  "1a1bc61f575c877f8cbe0a2dbd4dc2072602ada4a5c01d6ae6a1f2c371b59f25",
  "1ebfa0fb55184ec77576ecaea32e13a66cdc195ce4aaf24ac0614c78be2390c4",
  "f9e946dd28b5014d723f61c1f1b165f7e097d8d5aec864ef894beed71cfe26b0",
  "6e4ee1c98b5230b38e845f13479a2c8f12757d7437caf46246cdd909b17f1342",
  "e533b9615e378c995ee345fc83507c20ad695772e395a960c88a306b37cb8bc3",
  "3c7ad5a00d2921ce37ece67ffed9374b8fb5b24f1f2fd188a9583beca40c167b",
  "d988bce5233aff207c561741d9e502f212a00a65685f4dfde20ce60b199c2f84",
  "208c55f759ef121df8bfe559c5b3dedb0f9d7a991180dc1a86696e061fe21436",
  "16ee9caaf001bd7f7c49846cff85435e8ac2e797d4223ce5288109d7257fecc7",
  "fc845edacd3fa0d243dc655018363fafd153fe11cbed52dff26946a0e1248f85",
  "d97a425493d3f3973e709ca8d411f5706f25711fd673092ddfc25f0f7247bd61",
  "d4da1aec65107861b54062ed8d3d60c36ee86aa1f2437a375c629d1f1af9dbc1",
  "6a0e15acbbcb8987cdf58abe103135503684bc0ac4c6837ff5f80f9448692505",
  "70d7b51a015d3fbf0552dc9a03ea548ba88a0daaf0cc59a8d66e4b743ccdfdcc",
  "f479c4ba37b453b84df31f4d587b97b1304d23f70b02eda2bbd2d6af864b9c41",
  "29ad05a9aef9e064904fafb0e1401a38ceda162b3783ff74ac44f46f0f6c9a66",
  "8fd413d735ffbbf7b7e63b20c118071da1d3d58c54963e0f2452d188377f8936",
  "8c6883d52bb2b09bd06663cfbf37a71a8cc2111080fd6c42c9b4c0c7ba9ab393",
]);

export function reviewedFaqs(slug, faqs) {
  return faqs.filter(({ question, answer }) => !retiredFaqs.has(blockKey(JSON.stringify([slug, question, answer]))));
}
