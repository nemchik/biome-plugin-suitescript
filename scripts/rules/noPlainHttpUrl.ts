import { help, owasp, type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["pages-bad.js", 1],
    // Missed: a call split over lines (#323).
    ["matrix-split-calls.js", 0],
  ],
  description:
    "No `http://` URL passed to `https.*` (Oracle: N/https does not allow HTTP)",
  details:
    "External calls must use HTTPS. That NetSuite refuses an `http://` URL is unverified, and Oracle's skills and pages disagree ([C-054](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-054)).",
  example: "pages-bad.js",
  preset: "recommended",
  sources: [
    owasp(
      "OWASP skill, data in transit",
      "references/06-cryptography-data-protection.md",
    ),
    safe(
      "SAFE guide, security and privacy",
      "references/05-security-privacy.md",
    ),
    help("N/https", "section_4418229131"),
  ],
} satisfies RuleData;
