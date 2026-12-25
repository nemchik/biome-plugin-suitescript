import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";
import { loadedRecordCalls } from "../lib/loaded-record.ts";

const ALLOWED = ["setValue", "save"];

// Tier 1, Oracle's SAFE guide (`netsuite-sdf-safe-guide/SKILL.md`), governance best
// practices: "Prefer `submitFields()` over `load()`+`save()` | Half the governance
// cost". `references/02-governance-usage-units.md`: "Use `submitFields()` instead of
// `load()` + `save()` when possible." `references/03-performance-optimization.md`
// checklist: "Use `submitFields()` instead of `load()` + `save()` for updates."
//
// The code works, so `warn`; it is an Oracle checklist item and spends governance units it
// doesn't need to, so `recommended` (docs/rule-priority.md). Detection is narrow:
// a synchronous N/record `load` whose record is only changed with `setValue` (body
// fields) and saved, chained or through a variable that is never reassigned and never
// leaves the function. A read, a `setText`, any sublist call or any other use keeps
// it quiet. Every source's own cost table makes `submitFields` cheaper than `load`
// plus `save`, though they disagree on the unit counts (C-037), so the message states none.
// Measured (2026.2, docs/verification/results/governance-lookup-fields.md): on a custom
// record `submitFields` cost 2 units and `load` 2, as the SAFE guide says; on a customer 5
// and 5 (governance-customer-writes.md). On a transaction `load` cost 10
// (governance-load-transaction.md); `submitFields` there is unverified, 10 in the SAFE guide.
// Oracle's records reference marks a transaction's `trandate` and `shippingcost`
// `nlapiSubmitField: false`, but `submitFields` saves both, verified on an estimate (C-052,
// docs/verification/results/submit-fields-transaction-body.md). It saves 13 fields marked that way
// on a sales order or a purchase order too, the latter with `ignoreMandatoryFields: true` because
// a mandatory field was empty (submit-fields-orders.md), so no field is left out.
export const noRecordLoadForFieldUpdate = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const methods = loadedRecordCalls(node, model)?.map((c) => c.method);
    if (!methods?.includes("save") || !methods.includes("setValue")) return;
    if (!methods.every((method) => ALLOWED.includes(method))) return;
    registerDiagnostic(
      node,
      "warning",
      "This record is loaded only to set body fields and save; record.submitFields() does that for less governance.",
    );
  },
});
