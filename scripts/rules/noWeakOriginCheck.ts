import { owasp, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["noWeakOriginCheck.js", 9],
    ["noWeakOriginCheck-missing.js", 5],
    ["noWeakOriginCheck-loose.js", 6],
    ["noWeakOriginCheck-receivers.js", 6],
    ["noWeakOriginCheck-this-parameter.ts", 3],
    ["matrix-split-calls-client.js", 1],
    ["matrix-split-after-dot-client.js", 1],
    // Read by destructuring, a quoted key or a copy.
    ["parameter-read-message.js", 4],
  ],
  description:
    "No `message` listener that reads the event without a strict check of its `origin`",
  details:
    "A listener with no check is reported, and so is an `includes`/`indexOf`, unanchored or loose regex check of the `origin`.",
  preset: "recommended",
  sources: [
    owasp(),
    owasp("OWASP skill: client-side", "references/09-client-side-security.md"),
    owasp("OWASP skill: quick reference", "quick-reference.md"),
  ],
} satisfies RuleData;
