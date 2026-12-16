import type {
  AnyJsAstNode,
  JsCallExpression,
  SemanticModel,
} from "@biomejs/runtime/plugin";
import { optionsObject, propertyValue } from "./options.ts";
import { isStaticString } from "./suitescript.ts";

/** Matches query.runSuiteQL, runSuiteQLPaged and their .promise forms. */
export const SUITEQL = /(^|\.)runSuiteQL(Paged)?(\.promise)?$/;

/** The query argument of a runSuiteQL call, from an options object or a bare argument. */
export function suiteqlQuery(call: JsCallExpression): AnyJsAstNode | undefined {
  const options = optionsObject(call);
  return options
    ? propertyValue(options, "query")
    : call.arguments?.children()[0]?.children()[0];
}

/** The initializer of the same-file `const` an identifier expression reads. */
function constInitializer(
  identifier: AnyJsAstNode,
  model: SemanticModel,
): AnyJsAstNode | undefined {
  const reference = identifier.children()[0];
  if (reference?.kind !== "JS_REFERENCE_IDENTIFIER") return undefined;
  const declarator = model.binding(reference)?.syntax().parent;
  if (declarator?.kind !== "JS_VARIABLE_DECLARATOR") return undefined;
  const declaration = declarator.parent?.parent;
  if (
    declaration?.kind !== "JS_VARIABLE_DECLARATION" ||
    declaration.kindToken?.trim() !== "const"
  )
    return undefined;
  return declarator.initializer?.expression;
}

/**
 * The SQL of a runSuiteQL call when it is built only from literals. Given the semantic
 * model, a query read from a same-file `const` initialised that way counts too.
 */
export function staticSuiteql(
  call: JsCallExpression,
  model?: SemanticModel,
): string | undefined {
  let sql = suiteqlQuery(call);
  if (model && sql?.kind === "JS_IDENTIFIER_EXPRESSION")
    sql = constInitializer(sql, model);
  return sql && isStaticString(sql) ? sql.text : undefined;
}
