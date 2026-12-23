import {
  ast,
  defineRule,
  type JsCallExpression,
  registerDiagnostic,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import { resolveConst } from "../lib/bindings.ts";
import { loadedRecordCalls } from "../lib/loaded-record.ts";
import { callArguments, propertyValue, stringValue } from "../lib/options.ts";

const READS = ["getValue", "getText"];

/** Fields of a transaction that a lookup refuses. */
const REFUSED = new Set(["subtotal", "taxamountoverride"]);

/** The field a `getValue` or `getText` call reads, when the source shows it. */
function fieldRead(
  call: JsCallExpression,
  model: SemanticModel,
): string | undefined {
  const [argument] = callArguments(call);
  const field =
    argument?.kind === "JS_OBJECT_EXPRESSION"
      ? propertyValue(argument, "fieldId")
      : argument;
  return stringValue(resolveConst(field, model));
}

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
// A lookup refuses a transaction's `subtotal`, `taxamountoverride` and `createddate`
// (SSS_INVALID_SRCH_COL), and one refused column loses the whole call. Verified on invoices
// and assembly builds (docs/verification/results/lookup-fields-transaction-columns.md), and on
// sales and purchase orders, cash sales, credit memos, return authorizations, item
// fulfillments and receipts, vendor bills, customer payments and journal entries
// (docs/verification/results/lookup-fields-transaction-types.md); that
// other transaction types do the same is unverified. So a load that reads one of the first
// two is not reported, whatever the record type (Oracle's records reference lists `subtotal`
// on transactions only, and `taxamountoverride` nowhere), and for `createddate` the message
// names the column that has its value, `datecreated`. It says "a transaction's", since the
// reference lists a `createddate` column for some other records.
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
    const calls = loadedRecordCalls(node, model);
    if (!calls?.every(({ method }) => READS.includes(method))) return;
    const fields = calls.map(({ call }) => fieldRead(call, model));
    if (fields.some((field) => field && REFUSED.has(field))) return;
    const renamed = fields.includes("createddate")
      ? " (a transaction's createddate is datecreated there)"
      : "";
    registerDiagnostic(
      node,
      "warning",
      `This record is loaded only to read body fields; search.lookupFields() reads them for less governance${renamed}.`,
    );
  },
});
