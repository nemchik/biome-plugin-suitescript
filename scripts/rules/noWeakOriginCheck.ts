import { owasp, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["noWeakOriginCheck.js", 9],
    ["noWeakOriginCheck-missing.js", 5],
    ["noWeakOriginCheck-loose.js", 6],
    ["noWeakOriginCheck-receivers.js", 6],
  ],
  description:
    "No `message` listener that reads the event without checking its `origin`, and no `includes`/`indexOf`, unanchored or loose regex check of that `origin`",
  preset: "recommended",
  sources: [
    owasp(),
    owasp("OWASP skill: client-side", "references/09-client-side-security.md"),
    owasp("OWASP skill: quick reference", "quick-reference.md"),
  ],
} satisfies RuleData;
