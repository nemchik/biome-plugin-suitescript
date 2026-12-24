import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { assignedProperty, calledMember, oneLine } from "../lib/ast.ts";
import {
  constInitializer,
  declarationOf,
  isConstString,
  onlyValueOf,
} from "../lib/bindings.ts";
import { classify } from "../lib/classify.ts";
import { defineRule } from "../lib/file.ts";
import { callArguments } from "../lib/options.ts";
import { isStaticString } from "../lib/suitescript.ts";

const SINKS = ["innerHTML", "outerHTML"];
const CALL_SINKS = new Set(["insertAdjacentHTML", "write", "writeln"]);
/** Markup is often joined from many lines, each a step deeper. */
const STATIC = { follow: onlyValueOf, maxDepth: 100 };
const SANITIZED = /sanitize|escape|encode|purify/i;

// Oracle's OWASP skill: "No `innerHTML` with unsanitized content (use
// `textContent` for untrusted data)", and the same for `document.write`,
// `outerHTML` and `insertAdjacentHTML`. Its own safe example assigns a static
// string, so only a value that is not a literal is flagged, and a value wrapped
// in a call named like a sanitizer is skipped. Server scripts are left to
// noUnavailableServerGlobals. A value read from a same-file variable is static too, alone
// or in a concatenation or template, when static text is the only value the variable is
// ever given: a `const`, or a `let` or `var` that nothing else writes (#317).
// ADR 0013: `error`, at the OWASP skill's level for DOM XSS via innerHTML
// (OSCP-012, High). Its quick reference rates it Medium (P07); `SKILL.md` outranks
// it: docs/verification/contradictions.md, C-035 (not testable).
export const noUnsanitizedHtml = defineRule({
  query: ast("JS_ASSIGNMENT_EXPRESSION", "JS_CALL_EXPRESSION", {
    semantic: true,
  }),
  run(node, { model }) {
    let value: ReturnType<typeof callArguments>[number] | undefined;
    if (node.kind === "JS_ASSIGNMENT_EXPRESSION") {
      if (SINKS.includes(assignedProperty(node) ?? ""))
        value = node.children()[1];
    } else {
      const method = calledMember(node);
      if (!method || !CALL_SINKS.has(method)) return;
      const isInsert = method === "insertAdjacentHTML";
      if (
        !isInsert &&
        !(node.callee && oneLine(node.callee).startsWith("document."))
      )
        return;
      const args = callArguments(node);
      value = isInsert ? args[1] : args[0];
    }
    if (!value || isStaticString(value)) return;
    if (
      value.kind === "JS_IDENTIFIER_EXPRESSION" &&
      isStaticString(constInitializer(declarationOf(value, model)))
    )
      return;
    if (isConstString(value, model, STATIC)) return;
    if (value.kind === "JS_CALL_EXPRESSION" && SANITIZED.test(value.text))
      return;
    if (classify(node).side === "server") return;
    registerDiagnostic(
      value,
      "error",
      "Do not write unsanitized HTML; use textContent for untrusted data.",
    );
  },
});
