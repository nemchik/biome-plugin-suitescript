import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calleeText } from "../lib/ast.ts";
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
    if (!/\.postMessage$/.test(calleeText(node))) return;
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
