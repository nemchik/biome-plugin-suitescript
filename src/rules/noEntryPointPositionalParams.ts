import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { declaredType, functionName } from "../lib/script-side.ts";

const FUNCTION_KINDS = [
  "JS_FUNCTION_DECLARATION",
  "JS_FUNCTION_EXPRESSION",
  "JS_ARROW_FUNCTION_EXPRESSION",
  "JS_METHOD_OBJECT_MEMBER",
];

/** Whether `fn` is the callback passed to `define(...)`. */
const isDefineCallback = (fn: AnyJsAstNode) => {
  const call = fn.parent?.parent?.parent;
  return call?.kind === "JS_CALL_EXPRESSION" && call.callee?.text === "define";
};

/** Whether `fn` sits at module level: in no function, or only in the define() callback. */
function atModuleLevel(fn: AnyJsAstNode): boolean {
  const outer = fn.ancestors().filter((a) => FUNCTION_KINDS.includes(a.kind));
  return (
    outer.length === 0 ||
    (outer.length === 1 && !!outer[0] && isDefineCallback(outer[0]))
  );
}

// Tier 1, Oracle's upgrade skill. references/conversion-guide.md, "Step 6: Entry
// Point Migration": "All entry points receive a context object: Not individual
// parameters". references/script-type-changes.md, Suitelet: "Parameters |
// `(request, response)` | `(context)` with `.request` and `.response`", and the User
// Event 1.0 sample `function beforeLoad(type, form, request)`. SKILL.md's migration
// notes: "Entry point signature | function beforeLoad(type, form) | const beforeLoad =
// (context) =>".
// Verified (docs/verification/results/entry-point-positional-params.md, a hand check
// on a deployed 2.1 Suitelet): `onRequest` gets one argument, the second parameter is
// undefined, and `second.write(...)` throws a TypeError. So the rule is `error`, in
// `recommended` (ADR 0013).
// Reported: an entry point of the file's declared `@NScriptType` (matched by name,
// at module level: a property of the returned object, or a function declared beside
// it) with two or more parameters. An untagged file gets nothing: its type would be
// inferred from the same names, a guess (ADR 0005). Every 2.x entry point takes one
// argument, so the second parameter is reported whatever the script type.
export const noEntryPointPositionalParams = defineRule({
  query: ast(
    "JS_FUNCTION_DECLARATION",
    "JS_FUNCTION_EXPRESSION",
    "JS_ARROW_FUNCTION_EXPRESSION",
    "JS_METHOD_OBJECT_MEMBER",
  ),
  run(node) {
    const name = functionName(node);
    const type = declaredType(node);
    if (!name || !type?.entryPoints.includes(name)) return;
    const list = node
      .children()
      .find((c) => c.kind === "JS_PARAMETERS")
      ?.children()[0]
      ?.children();
    const second = list?.[1];
    if (!second || !atModuleLevel(node)) return;
    registerDiagnostic(
      second,
      "error",
      `Entry point '${name}' gets one context object, so '${second.text}' is always undefined: read it from the context (for example context.response).`,
    );
  },
});
