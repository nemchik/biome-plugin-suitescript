import {
  type AnyJsAstNode,
  ast,
  defineRule,
  registerDiagnostic,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import type { FunctionNode } from "../lib/ast.ts";
import { bodyCompletion } from "../lib/completion.ts";
import { entryPointsOf } from "../lib/entry-point-lookup.ts";
import { functionsOutsideDefineCopies } from "../lib/module-functions.ts";
import { CLIENT_VALIDATORS } from "../lib/script-types.ts";

/**
 * The validator NetSuite calls `fn` as. A function with a validator's name is one unless the
 * module is known not to return it.
 */
const validatorName = (
  fn: AnyJsAstNode,
  model: SemanticModel,
): string | undefined =>
  entryPointsOf(
    fn,
    model,
    (name) => CLIENT_VALIDATORS.includes(name),
    (name, file) => file.mayBeEntryPoint(name),
  ).find(({ file }) => file.side === "client")?.name;

/** Reports `node` when it is a validator that is async or can end without a value. */
function check(node: FunctionNode, model: SemanticModel): void {
  const name = validatorName(node, model);
  if (!name) return;
  if (node.asyncToken) {
    registerDiagnostic(
      node,
      "error",
      name === "saveRecord"
        ? "'saveRecord' cannot be async: NetSuite does not wait for the promise and treats it as true, so the record saves whatever it resolves to."
        : `'${name}' cannot be async: NetSuite does not wait for the promise and treats it as true, so the change goes through whatever it resolves to.`,
    );
    return;
  }
  if ("starToken" in node && node.starToken) return;
  if (node.body?.kind !== "JS_FUNCTION_BODY") return;
  const { bareReturn, end, valueReturn } = bodyCompletion(node.body, model);
  if (!end && !bareReturn) return;
  registerDiagnostic(
    node,
    "error",
    valueReturn
      ? `'${name}' can end without a value: return true or false on every path.`
      : `'${name}' must return true or false.`,
  );
}

// Oracle: saveRecord and validateField return "true ... false otherwise". A validator
// is flagged, once, when a path reaches its end or a `return;` with no value
// (src/lib/completion.ts says how paths are read). Not flagged, because the rule cannot
// tell: an arrow function with an expression body, a returned call or `undefined`, a
// generator (it returns an object at once), a class's method, one set on the `exports` of
// a factory given by name (`define(["exports"], factory)`), and a function under another
// name than the entry point's that reaches the returned object, an export or the `exports`
// of `define` through a call, another object or a variable that is assigned again
// (`entryPointsOf` follows the rest). Flagged although it never happens: a path that
// ends in a call to another file's function that always throws, and a TypeScript
// `switch` with a case for every member of a union and no `default`.
// ADR 0013: `error`, because a validator that returns no value is falsy, so the
// save or the change is silently rejected. Verified (2026.2) for saveRecord and
// validateField (docs/verification/results/client-validate-no-return.md): with no
// return statement the save was blocked and the field change held, with no message.
// A path with no value returns the same `undefined`. Unverified for validateLine,
// validateInsert and validateDelete, which Oracle documents the same way. That NetSuite
// reads a client script's entry points from `exports` and `module.exports` is unverified
// too: it is verified for server scripts
// (docs/verification/results/unrunnable-entry-scripts.md, fourth and sixth rounds).
//
// An `async saveRecord` is an `error` (ADR 0013: it silently does the wrong thing).
// Tier 2: the type definitions, `N/types.d.ts` (commit 47f9069,
// https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/N/types.d.ts#L151-L160):
// "Must be synchronous. NetSuite does not wait for a returned promise and treats it
// as true, so an async version cannot stop the action (verified for saveRecord on
// NetSuite 2026.2)." Verified by the type definitions repository on 2026.2
// (https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/verification/results/async-entry-points.md):
// "With `return false` after the awaits, the record **still saved**." The
// `validate*` entry points carry the same comment, and our client check on 2026.2
// shows they behave the same: a promise resolving to `false` from `validateField`,
// `validateLine`, `validateInsert` or `validateDelete` is not awaited and the change
// goes through (docs/verification/results/client-validate-async.md). So an async
// one is reported too, as `error`.
export const requireClientValidateReturn = defineRule({
  query: ast("JS_MODULE", "JS_SCRIPT", { semantic: true }),
  run(root, { model }) {
    for (const node of functionsOutsideDefineCopies(root)) check(node, model);
  },
});
