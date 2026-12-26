import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledMember } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import {
  hasProperty,
  hasSpread,
  objectMembers,
  optionsObject,
  propertyValue,
} from "../lib/options.ts";
import { definedOptions } from "../lib/required-options.ts";
import { tracedObject } from "../lib/traced-object.ts";

const METHODS = new Set(["createColumn", "createCondition", "createSort"]);
const RECEIVERS = new Set(["N/query", "N/query.Query"]);

/** Whether an object literal writes out all its keys: no spread and no computed key. */
const showsItsKeys = (object: AnyJsAstNode): boolean =>
  !hasSpread(object) &&
  objectMembers(object).every(
    (member) => member.children()[0]?.kind !== "JS_COMPUTED_MEMBER_NAME",
  );

/**
 * The columns written inline in the `columns` of a `create()` call that have a formula and no
 * type. One that also has a `fieldId` is left to `noQueryColumnFieldAndFormula`: NetSuite refuses
 * it for having both, with or without a type.
 */
function untypedFormulaColumns(
  options: AnyJsAstNode | undefined,
): AnyJsAstNode[] {
  if (!options || !showsItsKeys(options)) return [];
  const columns = propertyValue(options, "columns");
  if (columns?.kind !== "JS_ARRAY_EXPRESSION") return [];
  const items = columns.children()[0]?.children() ?? [];
  return items.filter(
    (column) =>
      column.kind === "JS_OBJECT_EXPRESSION" &&
      showsItsKeys(column) &&
      hasProperty(column, "formula") &&
      !hasProperty(column, "type") &&
      !hasProperty(column, "fieldId"),
  );
}

// Oracle (N/query, Query.createColumn and createCondition): "options.fieldId:
// required if options.formula is not used" and "options.type: required if
// options.formula is used"; createCondition's `operator` is required and
// createSort's `column` is required. The type definitions (N/query.d.ts) outrank
// the page and give a formula-only condition its own overload without `operator`,
// so `operator` is required only when there is no `formula`.
//
// A column's `type` (C-061): the type definitions make it optional with a formula, "in case it
// is not determined correctly from the formula", and the text of Oracle's page calls it
// optional too. Verified with one formula, a constant string (2026.2, a RESTlet,
// docs/verification/results/query-column-field-and-formula.md): without a `type` it throws
// INVALID_FORMULA_TYPE from Query.createColumn, from Component.createColumn and as a plain
// object in query.create's `columns`. Other formulas are unverified, inferred from that page.
// Oracle's query.create page: "If you specify a value for this parameter, the
// Query.createColumn(options) method is called on each object".
//
// A condition's `type` is unverified (C-062): the type definitions say "Required if
// options.formula is used" for one overload and make it optional for the other. The
// `condition` and `sort` of query.create are unverified too, and not checked.
//
// Only an options object literal without a spread is checked, and only on N/query itself or an
// object traced to it (a query from `query.create()` or `query.load()`, or a component): an
// object that is not traced may have a method of the same name with other options, as N/search
// has (#384, ADR 0005).
export const requireQueryOptions = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const method = calledMember(node);
    if (method === "create") {
      const columns = untypedFormulaColumns(optionsObject(node));
      if (columns.length === 0) return;
      if (tracedObject(node.callee?.children()[0], model) !== "N/query") return;
      for (const column of columns) {
        registerDiagnostic(
          column,
          "error",
          "A column in create() needs the 'type' option when it uses 'formula'.",
        );
      }
      return;
    }
    if (!method || !METHODS.has(method)) return;
    const defined = definedOptions(node);
    if (!defined) return;
    const problems: string[] = [];
    if (method === "createSort") {
      if (!defined.has("column")) problems.push("needs the 'column' option");
    } else {
      if (!defined.has("fieldId") && !defined.has("formula"))
        problems.push("needs a 'fieldId' or a 'formula' option");
      if (defined.has("formula") && !defined.has("type"))
        problems.push("needs the 'type' option when it uses 'formula'");
      if (
        method === "createCondition" &&
        !defined.has("operator") &&
        !defined.has("formula")
      )
        problems.push("needs the 'operator' option");
    }
    // Traced last, since most calls have the options they need.
    if (problems.length === 0) return;
    const receiver = tracedObject(node.callee?.children()[0], model);
    if (!receiver || !RECEIVERS.has(receiver)) return;
    for (const problem of problems) {
      registerDiagnostic(node, "error", `${method}() ${problem}.`);
    }
  },
});
