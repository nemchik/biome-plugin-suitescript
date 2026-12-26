import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledMember } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { objectNames, optionsObject, propertyValue } from "../lib/options.ts";
import { definedOptions } from "../lib/required-options.ts";
import { tracedObject } from "../lib/traced-object.ts";

const METHODS = new Set(["createColumn", "createCondition", "createSort"]);
const RECEIVERS = new Set(["N/query", "N/query.Query"]);

/**
 * The columns written inline in the `columns` of a `create()` call that have a formula and no
 * type. One that also has a `fieldId` is left to `noQueryColumnFieldAndFormula`: NetSuite refuses
 * it for having both, with or without a type.
 */
function untypedFormulaColumns(
  options: AnyJsAstNode | undefined,
): AnyJsAstNode[] {
  if (!options || objectNames(options).opaque) return [];
  const columns = propertyValue(options, "columns");
  if (columns?.kind !== "JS_ARRAY_EXPRESSION") return [];
  const items = columns.children()[0]?.children() ?? [];
  return items.filter((column) => {
    if (column.kind !== "JS_OBJECT_EXPRESSION") return false;
    const { names, opaque } = objectNames(column);
    return (
      !opaque &&
      names.includes("formula") &&
      !names.includes("type") &&
      !names.includes("fieldId")
    );
  });
}

// Oracle (N/query, Query.createColumn and createCondition): "options.fieldId:
// required if options.formula is not used" and "options.type: required if
// options.formula is used"; createCondition's `operator` is required and
// createSort's `column` is required. The type definitions (N/query.d.ts) give a
// formula-only condition its own overload without `operator`, so the rule asks for
// `operator` only when there is no `formula`. A test showed that overload is wrong (C-063,
// docs/verification/results/query-condition-sort-formula-type.md): without an `operator` a
// condition with a `formula` throws SSS_MISSING_REQD_ARGUMENT. The rule does not report that yet.
//
// A column's `type` (C-061): the type definitions make it optional with a formula, "in case it
// is not determined correctly from the formula", and the text of Oracle's page calls it
// optional too. Verified with a constant string (2026.2, a RESTlet,
// docs/verification/results/query-column-field-and-formula.md): without a `type` it throws
// INVALID_FORMULA_TYPE from Query.createColumn, from Component.createColumn and as a plain
// object in query.create's `columns`. Verified in Query.createColumn also with a constant
// number, a field and two functions
// (docs/verification/results/query-condition-sort-formula-type.md); those in the other two
// ways, and other formulas, are unverified, inferred from these pages.
// Oracle's query.create page: "If you specify a value for this parameter, the
// Query.createColumn(options) method is called on each object".
//
// A condition's `type` (C-062): the type definitions say "Required if options.formula is used"
// for one overload and make it optional for the other. Verified on the second page with two
// constants, a field, two functions and a comparison: without a `type` each throws
// INVALID_FORMULA_TYPE from Query.createCondition, from Component.createCondition and in the
// `condition` of query.create. An object in query.create's `sort` throws it too. The rule
// does not read `condition` or `sort`.
//
// Only an options object literal without a spread is checked. For `create()` a computed key, in
// the options or in a column, stops the check too. The call must be on N/query itself or an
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
