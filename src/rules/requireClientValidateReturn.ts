import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { descendants, functionName } from "../lib/ast.ts";
import { classify } from "../lib/classify.ts";

const VALIDATORS = [
  "saveRecord",
  "validateField",
  "validateLine",
  "validateInsert",
  "validateDelete",
];

// Oracle: saveRecord and validateField return "true ... false otherwise". Only a
// body with no `return <value>` at all is flagged; code paths are not analysed.
// ADR 0013: `error`, because a validator that returns no value is falsy, so the
// save or the change is silently rejected. Verified (2026.2) for saveRecord and
// validateField (docs/verification/results/client-validate-no-return.md): with no
// return statement the save was blocked and the field change held, with no message.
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
  ),
  run(node) {
    const name = functionName(node);
    if (!name || !VALIDATORS.includes(name)) return;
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
    const body = node.children().find((c) => c.kind === "JS_FUNCTION_BODY");
    if (!body) return;
    for (const d of descendants(body)) {
      if (d.kind === "JS_RETURN_STATEMENT" && d.children().length > 0) return;
    }
    registerDiagnostic(node, "error", `'${name}' must return true or false.`);
  },
});
