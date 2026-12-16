import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { declaredType, functionName, isFunction } from "../lib/script-side.ts";

const WRITE = /response\.(write|writeLine)$/i;

/** Whether `node` is inside the arguments of a `response.write`/`writeLine` call. */
const isWritten = (node: AnyJsAstNode) =>
  node
    .ancestors()
    .some(
      (a) =>
        a.kind === "JS_CALL_EXPRESSION" && WRITE.test(a.callee?.text ?? ""),
    );

/**
 * Whether `node` is returned from an entry point of a file that declares
 * `@NScriptType Restlet`: inside a `return` (or a concise arrow body) of a function
 * named `get`, `post`, `put` or `delete`, not of a function nested in it.
 */
function isReturnedFromRestlet(node: AnyJsAstNode): boolean {
  const type = declaredType(node);
  if (type?.name !== "Restlet") return false;
  let returned = false;
  for (const ancestor of node.ancestors()) {
    if (ancestor.kind === "JS_RETURN_STATEMENT") returned = true;
    if (!isFunction(ancestor)) continue;
    const concise =
      ancestor.kind === "JS_ARROW_FUNCTION_EXPRESSION" &&
      ancestor.children().at(-1)?.kind !== "JS_FUNCTION_BODY";
    const name = functionName(ancestor);
    return (returned || concise) && !!name && type.entryPoints.includes(name);
  }
  return false;
}

// Tier 0: docs/adr/0005-guessing-rules-are-in-no-preset.md.
// Oracle's OWASP skill: "Returning stack traces, internal IDs, script file paths,
// or record structure details in error responses gives attackers a map of the
// system." Reported: a `.stack` read inside the arguments of `response.write`/
// `writeLine`, or returned from a RESTlet entry point (`get`, `post`, `put`,
// `delete`, matched by name) in a file that declares `@NScriptType Restlet` (#40).
// An untagged file's RESTlet returns are not checked: inference is a guess (ADR 0005).
// With the declared type the detection is reliable, so the rule is in `recommended`.
// Logging `e.stack` is allowed (C-024, not testable), so a logged stack is not reported.
// ADR 0013: `warn`, at the OWASP skill's level for verbose errors (OSCP-021,
// Medium). Its quick reference rates stack traces High (P32); `SKILL.md` outranks it:
// docs/verification/contradictions.md, C-035 (not testable).
export const noStackInResponse = defineRule({
  query: ast("JS_STATIC_MEMBER_EXPRESSION"),
  run(node) {
    if (node.children()[1]?.text !== "stack") return;
    if (!isWritten(node) && !isReturnedFromRestlet(node)) return;
    registerDiagnostic(
      node,
      "warning",
      "Do not send a stack trace to the client.",
    );
  },
});
