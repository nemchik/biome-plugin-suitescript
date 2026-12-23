import { owasp, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-client.js", 4],
    ["innerhtml-const.js", 1],
    ["noUnsanitizedHtml-static-variable.js", 0],
    ["noUnsanitizedHtml-written-variable.js", 20],
    ["noUnsanitizedHtml-for-in-initializer.cjs", 1],
    // One is missed: `document.write` split over lines (#323).
    ["matrix-split-calls-client.js", 1],
  ],
  description:
    "No non-static value assigned to `innerHTML`/`outerHTML` or passed to `insertAdjacentHTML`/`document.write` (client scripts)",
  details:
    "Static HTML is a string literal, a template or a concatenation, and may read variables declared in the same file whose only value is static HTML. A variable that anything else writes (an assignment, a loop, a second declaration) is reported.",
  preset: "recommended",
  sources: [owasp()],
} satisfies RuleData;
