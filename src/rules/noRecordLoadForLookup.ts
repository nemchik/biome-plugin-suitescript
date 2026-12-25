import {
  ast,
  type JsCallExpression,
  registerDiagnostic,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import { resolveConst } from "../lib/bindings.ts";
import { defineRule } from "../lib/file.ts";
import { loadedRecordCalls } from "../lib/loaded-record.ts";
import { moduleOfReceiver } from "../lib/module-calls.ts";
import { callArguments, propertyValue, stringValue } from "../lib/options.ts";
import { isTransactionType } from "../lib/transaction-types.ts";

const READS = ["getValue", "getText"];

/** Fields that a lookup on a transaction refuses. */
const REFUSED = new Set([
  "couponcode",
  "currencyname",
  "currencysymbol",
  "discountitem",
  "discountrate",
  "discounttotal",
  "fob",
  "linkedtrackingnumbers",
  "orderstatus",
  "salesgroup",
  "subtotal",
  "taxamountoverride",
]);

/**
 * Fields that a lookup on a transaction refuses, or leaves empty (`taxitem`), and that are
 * search columns of some other records, such as a customer's `balance`.
 */
const REFUSED_ON_TRANSACTION = new Set([
  "balance",
  "employee",
  "istaxable",
  "promocode",
  "taxitem",
  "taxrate",
]);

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

/**
 * The record type a `record.load({ type })` call names, as its `record.Type` value
 * (`salesorder`), from a string or an enum member; undefined when the source does not show
 * it. A member is its value in capitals with underscores (`record.Type.SALES_ORDER`).
 */
function loadedType(
  call: JsCallExpression,
  model: SemanticModel,
): string | undefined {
  const [options] = callArguments(call);
  if (options?.kind !== "JS_OBJECT_EXPRESSION") return undefined;
  const type = resolveConst(propertyValue(options, "type"), model);
  const text = stringValue(type);
  if (text !== undefined) return text.toLowerCase();
  if (type?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return undefined;
  const [types, member] = type.children();
  if (types?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return undefined;
  const [receiver, name] = types.children();
  const module = receiver && moduleOfReceiver(receiver, model);
  return (module === "N/record" || module === "N/search") &&
    name?.text === "Type"
    ? member?.text.replaceAll("_", "").toLowerCase()
    : undefined;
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
// A lookup on a transaction refuses the fields in REFUSED and REFUSED_ON_TRANSACTION and
// `createddate` (SSS_INVALID_SRCH_COL), and one refused column loses the whole call. The one
// it accepts is `taxitem`, which came back empty on the five sales types whose record had a
// value. Verified on invoices, sales and purchase orders, cash sales, credit memos, return
// authorizations, item fulfillments and receipts, vendor bills, customer payments and journal
// entries (docs/verification/results/lookup-fields-transaction-types.md), and for `subtotal`,
// `taxamountoverride` and `createddate` on assembly builds too
// (docs/verification/results/lookup-fields-transaction-columns.md); that other transaction
// types do the same is unverified, inferred from those pages.
// So a load that reads a REFUSED field is not reported, whatever the record type: Oracle's
// records reference has none of them as both a field and a search column of another record,
// but `discounttotal` on `invoicegroup`, which was not tested, so the rule stays quiet there
// too. It also lists `promocode` as a search column of a transaction (C-057). The fields in
// REFUSED_ON_TRANSACTION are search columns of some other records there, so a load that reads one
// is reported when its type is known and not a transaction, also on a record with the field and no
// such column, such as a vendor's `taxitem`. For `createddate` the message names the column that
// has its value, `datecreated`. It says "a transaction's", since the reference lists a
// `createddate` column for some other records.
//
// Governance costs are a platform claim the skills disagree on (C-037): the SAFE guide
// and Oracle's `search.lookupFields` page say 1 unit, the upgrade skill's
// `references/breaking-changes.md` says 5. Verified on a customer
// (docs/verification/results/governance-lookup-fields.md): `lookupFields` cost 1 unit
// and `record.load` 5, and on a sales order, an invoice and a journal entry 1 and 10
// (docs/verification/results/governance-load-transaction.md), as the SAFE guide says. The
// message states no unit counts, since the cost of `load` depends on the record type.
export const noRecordLoadForLookup = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const calls = loadedRecordCalls(node, model);
    if (!calls?.every(({ method }) => READS.includes(method))) return;
    const fields = calls.map(({ call }) => fieldRead(call, model));
    if (fields.some((field) => field && REFUSED.has(field))) return;
    if (fields.some((field) => field && REFUSED_ON_TRANSACTION.has(field))) {
      const type = loadedType(node, model);
      if (type === undefined || isTransactionType(type)) return;
    }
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
