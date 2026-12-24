import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledObject, calleeText, isFunction } from "../lib/ast.ts";
import { isEntryPoint } from "../lib/entry-point-lookup.ts";
import { defineRule } from "../lib/file.ts";
import { callArguments } from "../lib/options.ts";

const RECORD_CALLS = ["record.load", "record.submitFields", "record.delete"];

const isBeforeSubmit = (name: string) => name === "beforeSubmit";

// Tier 3, Oracle help, Optimizing Script Architecture and Code (subsect_0804042112): "Do not
// reload or edit the same record synchronously in the beforeSubmit event." That is advice.
// Its reason, that a reload there fails with "Record has been changed", is unverified, and
// Oracle does not say it of submitFields or delete. Only calls whose id is the context's
// newRecord.id are reported, in a function named beforeSubmit or one the module returns,
// exports or sets on `exports` as beforeSubmit (`isEntryPoint`).
export const noBeforeSubmitRecordReload = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    if (calledObject(node) !== "record") return;
    const callee = calleeText(node);
    if (!RECORD_CALLS.includes(callee)) return;
    const options = callArguments(node)[0];
    if (!options || !/\bid\s*:\s*[\w.]*newRecord\.id\b/.test(options.text))
      return;
    const inBeforeSubmit = node
      .ancestors()
      .filter(isFunction)
      .some((fn) => isEntryPoint(fn, model, isBeforeSubmit));
    if (!inBeforeSubmit) return;
    registerDiagnostic(
      node,
      "error",
      `${callee}() on the record being saved is not allowed in beforeSubmit.`,
    );
  },
});
