import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { loadedRecordMethods } from "../lib/loaded-record.ts";

const READS = ["getValue", "getText"];

// Tier 1, Oracle's SAFE guide (`netsuite-sdf-safe-guide/SKILL.md`), pitfall 47:
// "Using record.load() for Single Fields: `record.load()` costs 5-10 units. For
// reading a few fields, use `search.lookupFields()` which costs only 1 unit - 5-10x
// cheaper." Its governance checklist: "Use `search.lookupFields()` (1 unit) instead
// of `record.load()` (5-10 units) for field reads." `references/02-governance-usage-units.md`:
// "Use `lookupFields()` instead of `load()` for read-only access."
//
// The code works, so `warn`; it is an Oracle pitfall and spends governance units it doesn't
// need to, so `recommended` (docs/rule-priority.md). Detection is narrow:
// a synchronous N/record `load` whose record is only read with `getValue` or
// `getText` (body fields), chained or through a variable that is never reassigned
// and never leaves the function. Any sublist call, save, or other use keeps it quiet.
// The swap is not always mechanical: `lookupFields` returns select fields as
// `{ value, text }` arrays and takes search column names, and Oracle's
// `search.lookupFields` page says long-text multiselect values are truncated there
// and points to `record.load` for them.
//
// Governance costs are a platform claim the skills disagree on (C-037): the SAFE guide
// and Oracle's `search.lookupFields` page say 1 unit, the upgrade skill's
// `references/breaking-changes.md` says 5. Verified on a customer
// (docs/verification/results/governance-lookup-fields.md): `lookupFields` cost 1 unit
// and `record.load` 5, as the SAFE guide says. The message still states no unit counts,
// since `load` costs more on a transaction.
export const noRecordLoadForLookup = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const methods = loadedRecordMethods(node, model);
    if (!methods?.every((method) => READS.includes(method))) return;
    registerDiagnostic(
      node,
      "warning",
      "This record is loaded only to read body fields; search.lookupFields() reads them for less governance.",
    );
  },
});
