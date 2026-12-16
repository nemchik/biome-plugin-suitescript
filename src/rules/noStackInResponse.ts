import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { descendants } from "../lib/script-side.ts";

// Tier 0: docs/adr/0005-guessing-rules-are-in-no-preset.md.
// Oracle's OWASP skill: "Returning stack traces, internal IDs, script file paths,
// or record structure details in error responses gives attackers a map of the
// system." LOW CONFIDENCE, so no preset includes it: only a `.stack` read inside
// the arguments of `response.write`/`writeLine` is detected, not one returned from
// a RESTlet.
// ADR 0013: `warn`, at the OWASP skill's level for verbose errors (OSCP-021,
// Medium). Its quick reference rates stack traces High (P32); `SKILL.md` outranks it:
// docs/verification/contradictions.md, C-018 (not testable).
export const noStackInResponse = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    if (!/response\.(write|writeLine)$/i.test(node.callee?.text ?? "")) return;
    for (const child of descendants(node)) {
      if (
        child.kind === "JS_STATIC_MEMBER_EXPRESSION" &&
        child.children()[1]?.text === "stack"
      ) {
        registerDiagnostic(
          child,
          "warning",
          "Do not send a stack trace to the client.",
        );
      }
    }
  },
});
