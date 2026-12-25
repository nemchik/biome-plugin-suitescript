import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledFunction, withoutPromise } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { callsSuiteql, staticSuiteql } from "../lib/suiteql.ts";
import { tracedObject } from "../lib/traced-object.ts";

const PAGED = "N/query.runSuiteQLPaged";

// Oracle (query.runSuiteQLPaged): "You must specify a sorting order in the query
// definition when using this method to avoid duplicate or missing results. The
// query definition must provide a unique and unambiguous sorting order with a
// specified precedence." Only a query built from literals can be checked,
// in the call or in a `const` it reads.
// ADR 0013: `error`, because duplicate or missing results are a silent wrong
// result. Oracle's claim; not reproduced (2026.2,
// docs/verification/results/suiteql-paged-order-by.md): 10 passes of 15 pages with no
// ORDER BY, a non-unique one and DISTINCT gave no duplicate or missing row in a quiet
// sandbox, which does not rule it out.
// Only N/query's own function is checked, also taken out of the module first
// (`const { runSuiteQLPaged } = query`, but not `import { runSuiteQLPaged }`): a project's
// wrapper of the same name may add the ORDER BY itself (#390, ADR 0005).
export const requireOrderByForPagedSuiteQL = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    if (calledFunction(node) !== "runSuiteQLPaged" || !callsSuiteql(node))
      return;
    const sql = staticSuiteql(node, model);
    if (!sql || /\bORDER\s+BY\b/i.test(sql)) return;
    if (tracedObject(withoutPromise(node.callee), model, true) !== PAGED)
      return;
    registerDiagnostic(
      node,
      "error",
      "A paged SuiteQL query needs an ORDER BY to avoid duplicate or missing results.",
    );
  },
});
