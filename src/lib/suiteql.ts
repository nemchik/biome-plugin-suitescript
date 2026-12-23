import type {
  AnyJsAstNode,
  JsCallExpression,
  SemanticModel,
} from "@biomejs/runtime/plugin";
import { constInitializer, declarationOf } from "./bindings.ts";
import { callArguments, optionsObject, propertyValue } from "./options.ts";
import { isStaticString } from "./suitescript.ts";

/** Matches query.runSuiteQL, runSuiteQLPaged and their .promise forms. */
export const SUITEQL = /(^|\.)runSuiteQL(Paged)?(\.promise)?$/;

/** The query argument of a runSuiteQL call, from an options object or a bare argument. */
export function suiteqlQuery(call: JsCallExpression): AnyJsAstNode | undefined {
  const options = optionsObject(call);
  return options ? propertyValue(options, "query") : callArguments(call)[0];
}

/**
 * The SQL of a runSuiteQL call when it is built only from literals, in the call or in a
 * same-file `const` it reads.
 */
export function staticSuiteql(
  call: JsCallExpression,
  model: SemanticModel,
): string | undefined {
  let sql = suiteqlQuery(call);
  if (sql?.kind === "JS_IDENTIFIER_EXPRESSION")
    sql = constInitializer(declarationOf(sql, model));
  return sql && isStaticString(sql) ? sql.text : undefined;
}
