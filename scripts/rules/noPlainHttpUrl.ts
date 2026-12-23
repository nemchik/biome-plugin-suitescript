import { help, type RuleData } from "../sources.ts";

export default {
  description:
    "No `http://` URL passed to `https.*` (Oracle: N/https does not allow HTTP)",
  details:
    "That NetSuite refuses the request is unverified, and Oracle's pages disagree ([C-054](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-054)).",
  example: "pages-bad.js",
  preset: "recommended",
  sources: [help("N/https", "section_4418229131")],
} satisfies RuleData;
