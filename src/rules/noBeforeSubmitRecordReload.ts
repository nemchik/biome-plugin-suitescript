import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calleeText, enclosingFunctionNames } from "../lib/ast.ts";
import { callArguments } from "../lib/options.ts";

const RECORD_CALLS = ["record.load", "record.submitFields", "record.delete"];

// Tier 3, Oracle help, Optimizing Script Architecture and Code (subsect_0804042112): "Do not
// reload or edit the same record synchronously in the beforeSubmit event." That is advice.
// Its reason, that a reload there fails with "Record has been changed", is unverified, and
// Oracle does not say it of submitFields or delete. Only calls whose id is the context's
// newRecord.id are reported.
export const noBeforeSubmitRecordReload = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    const callee = calleeText(node);
    if (!RECORD_CALLS.includes(callee)) return;
    const options = callArguments(node)[0];
    if (!options || !/\bid\s*:\s*[\w.]*newRecord\.id\b/.test(options.text))
      return;
    if (!enclosingFunctionNames(node).includes("beforeSubmit")) return;
    registerDiagnostic(
      node,
      "error",
      `${callee}() on the record being saved is not allowed in beforeSubmit.`,
    );
  },
});
