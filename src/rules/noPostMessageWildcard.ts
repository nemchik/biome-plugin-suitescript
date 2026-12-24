import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledMember } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { callArguments, stringValue } from "../lib/options.ts";

// Oracle's OWASP skill: "`postMessage` uses specific origin (never `'*'`)".
// Sending with a wildcard target origin lets any website receive the message.
// ADR 0013: `error`, at the OWASP skill's level for wildcard postMessage origins,
// whose bad example is `postMessage(sensitiveData, '*')` (OSCP-038, High). SAFE
// pitfall 31's `'*'` is a code sample, not advice: docs/verification/contradictions.md,
// C-020 (not testable).
export const noPostMessageWildcard = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    if (calledMember(node) !== "postMessage") return;
    const origin = callArguments(node)[1];
    if (stringValue(origin) === "*") {
      registerDiagnostic(
        origin ?? node,
        "error",
        "Pass postMessage() a specific target origin, never '*'.",
      );
    }
  },
});
