import { owasp, type RuleData } from "../../scripts/sources.ts";
import { calls } from "../facts/calls.ts";
import { rule } from "../facts/rule.ts";
import { callArguments, stringValue } from "../lib/options.ts";

// Oracle's OWASP skill: "`postMessage` uses specific origin (never `'*'`)".
// Sending with a wildcard target origin lets any website receive the message.
// ADR 0013: `error`, at the OWASP skill's level for wildcard postMessage origins,
// whose bad example is `postMessage(sensitiveData, '*')` (OSCP-038, High). SAFE
// pitfall 31's `'*'` is a code sample, not advice: docs/verification/contradictions.md,
// C-020 (not testable).
export const noPostMessageWildcard = rule((file, report) => {
  for (const { isPromise, member, node } of calls(file)) {
    if (member !== "postMessage" || isPromise) continue;
    const origin = callArguments(node)[1];
    if (origin && stringValue(origin) === "*") {
      report(
        origin,
        "error",
        "Pass postMessage() a specific target origin, never '*'.",
      );
    }
  }
});

export default {
  cases: [
    ["r-client.js", 1],
    ["matrix-split-calls-client.js", 1],
    ["matrix-split-after-dot-client.js", 1],
  ],
  description: "No `'*'` target origin in `postMessage`",
  preset: "recommended",
  sources: [owasp()],
} satisfies RuleData;
