import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calleeText } from "../lib/ast.ts";
import { isConstString } from "../lib/bindings.ts";
import { optionsObject, propertyValue } from "../lib/options.ts";
import { SUITEQL } from "../lib/suiteql.ts";
import { isStaticString } from "../lib/suitescript.ts";

// Building SuiteQL from variables invites injection and defeats query plan
// caching; pass values through `params` placeholders instead. A bare variable
// is not flagged because its contents are unknown. A call that passes `params`
// is skipped: the OWASP skill's own examples build `IN (${placeholders})` and an
// allowlisted `ORDER BY ${column}` into the text and bind the values through
// `params`. A query spliced together only from same-file `const` strings (a table
// name, which cannot be a `?` parameter) is fixed in the source, so it is skipped,
// up to 100 joins deep: a long query is often joined from many lines (#317).
// ADR 0013: `error`, at the OWASP skill's level for string-built SuiteQL (OSCP-001,
// Critical).
export const noDynamicSuiteQL = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    if (!SUITEQL.test(calleeText(node))) return;
    const options = optionsObject(node);
    if (options && propertyValue(options, "params")) return;
    const sql = options
      ? propertyValue(options, "query")
      : node.arguments?.children()[0]?.children()[0];
    if (
      sql &&
      !isStaticString(sql) &&
      !isConstString(sql, model, { maxDepth: 100 }) &&
      sql.kind !== "JS_IDENTIFIER_EXPRESSION"
    ) {
      registerDiagnostic(
        sql,
        "error",
        "Build SuiteQL with ? placeholders and params, not string concatenation.",
      );
    }
  },
});
