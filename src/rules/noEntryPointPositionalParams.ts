import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { oneLine } from "../lib/ast.ts";
import { classify } from "../lib/classify.ts";
import {
  entryPointsOf,
  mayGetSecondArgument,
} from "../lib/entry-point-lookup.ts";
import { defineRule } from "../lib/file.ts";
import { isAtModuleLevel } from "../lib/module-functions.ts";
import { parametersOf } from "../lib/parameters.ts";

/** Whether `parameter` has a default (`logger = log`), so it is not undefined. */
const hasDefault = (parameter: AnyJsAstNode): boolean =>
  parameter.children().some((c) => c.kind === "JS_INITIALIZER_CLAUSE");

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
// for client scripts. Not a parameter with a default, which is not undefined. Not a function
// that only has the name, when the returned names can be read and leave it out: here the name
// is the whole claim. Not one the script itself may give a second argument, which the
// parameter can then have (`mayGetSecondArgument`). Not one in a later `define`: NetSuite runs the first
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
    const extra = parametersOf(node)
      .slice(1)
      .find((parameter) => !hasDefault(parameter));
    if (!extra) return;
    const type = classify(node).declaredType;
    if (!type) return;
    const [entryPoint] = entryPointsOf(
      node,
      model,
      (name) => type.entryPoints.includes(name),
      (name, { returnedNames }) =>
        isAtModuleLevel(node) && returnedNames?.includes(name) !== false,
    );
    if (!entryPoint || mayGetSecondArgument(node, model)) return;
    registerDiagnostic(
      extra,
      "error",
      `Entry point '${entryPoint.name}' gets one context object, so '${oneLine(extra)}' is always undefined: read it from the context (for example context.response).`,
    );
  },
});
