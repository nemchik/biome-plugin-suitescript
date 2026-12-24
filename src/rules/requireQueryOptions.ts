import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledMember } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { definedOptions } from "../lib/required-options.ts";
import { tracedObject } from "../lib/traced-object.ts";

const METHODS = new Set(["createColumn", "createCondition", "createSort"]);
const RECEIVERS = new Set(["N/query", "N/query.Component", "N/query.Query"]);

// Oracle (N/query, Query.createColumn and createCondition): "options.fieldId:
// required if options.formula is not used" and "options.type: required if
// options.formula is used"; createCondition's `operator` is required and
// createSort's `column` is required. The type definitions (N/query.d.ts) outrank
// the page and give a formula-only condition its own overload without `operator`,
// so `operator` is required only when there is no `formula`. They type `type?` as
// optional with the formula, but their own comment says "Required if options.formula
// is used", which agrees with the page. Only an options object literal without a
// spread is checked, and only on N/query itself or an object traced to it (a query from
// `query.create()` or `query.load()`, or a component): an object that is not traced may have
// a method of the same name with other options, as N/search has (#384, ADR 0005).
export const requireQueryOptions = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const method = calledMember(node);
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
