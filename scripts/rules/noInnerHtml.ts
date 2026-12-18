import { owasp, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-client.js", 4],
    ["innerhtml-const.js", 1],
  ],
  description:
    "No non-static value assigned to `innerHTML`/`outerHTML` or passed to `insertAdjacentHTML`/`document.write` (client scripts)",
  preset: "recommended",
  sources: [owasp()],
} satisfies RuleData;
