import type { AnyJsAstNode, SemanticModel } from "@biomejs/runtime/plugin";
import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { isFunction, oneLine } from "../lib/ast.ts";
import { classify } from "../lib/classify.ts";
import { entryPointsOf, readsOfFunction } from "../lib/entry-point-lookup.ts";
import { isFactory } from "../lib/module-functions.ts";
import { callArguments } from "../lib/options.ts";
import { parametersOf } from "../lib/parameters.ts";

/** Whether `fn` sits at module level: in no function, or only in the factory of the `define` NetSuite runs. */
function atModuleLevel(fn: AnyJsAstNode): boolean {
  const outer = fn.ancestors().filter(isFunction);
  return outer.length === 0 || (outer.length === 1 && isFactory(outer[0]));
}

/** Whether the script itself calls `fn` with a second argument, so its parameter can have a value. */
const isCalledWithMore = (fn: AnyJsAstNode, model: SemanticModel): boolean =>
  readsOfFunction(fn, model).some(
    ({ parent }) =>
      parent?.kind === "JS_CALL_EXPRESSION" && callArguments(parent).length > 1,
  );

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
// it; or a function the module returns, exports or sets on `exports` under that name,
// `entryPointsOf`) with two or more parameters. That NetSuite reads `exports` is unverified
// for client scripts. Not one the script itself calls with a second argument, which the
// parameter can then have. Not one in a later `define`: NetSuite runs the first
// (docs/verification/results/unrunnable-entry-scripts.md). An untagged file gets
// nothing: its type would be inferred from the same names, a guess (ADR 0005). Every
// 2.x entry point takes one argument, so the second parameter is reported whatever the
// script type.
export const noEntryPointPositionalParams = defineRule({
  query: ast(
    "JS_FUNCTION_DECLARATION",
    "JS_FUNCTION_EXPRESSION",
    "JS_ARROW_FUNCTION_EXPRESSION",
    "JS_METHOD_OBJECT_MEMBER",
    { semantic: true },
  ),
  run(node, { model }) {
    const second = parametersOf(node)[1];
    if (!second) return;
    const type = classify(node).declaredType;
    if (!type) return;
    const [entryPoint] = entryPointsOf(
      node,
      model,
      (name) => type.entryPoints.includes(name),
      () => atModuleLevel(node),
    );
    if (!entryPoint || isCalledWithMore(node, model)) return;
    registerDiagnostic(
      second,
      "error",
      `Entry point '${entryPoint.name}' gets one context object, so '${oneLine(second)}' is always undefined: read it from the context (for example context.response).`,
    );
  },
});
