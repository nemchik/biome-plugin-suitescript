import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { functionName } from "../lib/ast.ts";
import { classify } from "../lib/classify.ts";
import { bodyCompletion } from "../lib/completion.ts";
import { CLIENT_VALIDATORS } from "../lib/script-types.ts";

// Oracle: saveRecord and validateField return "true ... false otherwise". A validator
// is flagged, once, when a path reaches its end or a `return;` with no value
// (src/lib/completion.ts says how paths are read). Not flagged, because the rule cannot
// tell: an arrow function with an expression body, a returned call or `undefined`, a
// generator (it returns an object at once), a class's method, and a function bound to
// another name than the entry point's. Flagged although it never happens: a path that
// ends in a call to another file's function that always throws, and a TypeScript
// `switch` with a case for every member of a union and no `default`.
// ADR 0013: `error`, because a validator that returns no value is falsy, so the
// save or the change is silently rejected. Verified (2026.2) for saveRecord and
// validateField (docs/verification/results/client-validate-no-return.md): with no
// return statement the save was blocked and the field change held, with no message.
// A path with no value returns the same `undefined`. Unverified for validateLine,
// validateInsert and validateDelete, which Oracle documents the same way.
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
  query: ast(
    "JS_FUNCTION_DECLARATION",
    "JS_FUNCTION_EXPRESSION",
    "JS_ARROW_FUNCTION_EXPRESSION",
    "JS_METHOD_OBJECT_MEMBER",
    { semantic: true },
  ),
  run(node, { model }) {
    const name = functionName(node);
    if (!name || !CLIENT_VALIDATORS.includes(name)) return;
    const file = classify(node);
    if (file.side !== "client") return;
    // A function the module does not return is not an entry point.
    if (!file.mayBeEntryPoint(name)) return;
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
  },
});
