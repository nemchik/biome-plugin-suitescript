import { help, owasp, type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["pages-bad.js", 1],
    ["matrix-split-calls.js", 1],
    ["https-quoted-keys.js", 2],
  ],
  description:
    "No `http://` URL passed to `https.*` (Oracle: N/https does not allow HTTP)",
  details:
    "External calls must use HTTPS. `https.get`, `post` and `request` throw `SSS_INVALID_URL` for an `http://` URL (verified in a RESTlet, [C-054](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-054)). The other methods are unverified.",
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
  verifications: ["https-plain-http-url"],
} satisfies RuleData;
