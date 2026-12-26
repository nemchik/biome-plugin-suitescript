import type {
  AnyJsAstNode,
  JsCallExpression,
  JsTemplateElement,
  JsTemplateExpression,
  SemanticModel,
} from "@biomejs/runtime/plugin";
import { calledFunction, calleeText } from "./ast.ts";
import {
  bareValue,
  constInitializer,
  declarationOf,
  resolveConst,
} from "./bindings.ts";
import {
  callArguments,
  optionsObject,
  propertyValue,
  unquote,
} from "./options.ts";
import { decodeEscapes, isPlus, isUntaggedTemplate } from "./strings.ts";
import { isStaticString } from "./suitescript.ts";

/** Matches query.runSuiteQL, runSuiteQLPaged and their .promise forms. */
const SUITEQL = /(^|\.)runSuiteQL(Paged)?(\.promise)?$/;

/** Whether a call is of query.runSuiteQL, runSuiteQLPaged or their .promise forms. */
export function callsSuiteql(call: JsCallExpression): boolean {
  const name = calledFunction(call);
  return (
    (name === "runSuiteQL" || name === "runSuiteQLPaged") &&
    SUITEQL.test(calleeText(call))
  );
}

/** The query argument of a runSuiteQL call, from an options object or a bare argument. */
export function suiteqlQuery(call: JsCallExpression): AnyJsAstNode | undefined {
  const options = optionsObject(call);
  return options ? propertyValue(options, "query") : callArguments(call)[0];
}

/** The expression that builds the query, in the call or in a same-file `const` it reads. */
function queryExpression(
  call: JsCallExpression,
  model: SemanticModel,
): AnyJsAstNode | undefined {
  const sql = suiteqlQuery(call);
  return sql?.kind === "JS_IDENTIFIER_EXPRESSION"
    ? constInitializer(declarationOf(sql, model))
    : sql;
}

/**
 * The SQL of a runSuiteQL call when it is built only from literals, in the call or in a
 * same-file `const` it reads.
 */
export function staticSuiteql(
  call: JsCallExpression,
  model: SemanticModel,
): string | undefined {
  const sql = queryExpression(call, model);
  return sql && isStaticString(sql) ? sql.text : undefined;
}

/** What `suiteqlText` puts where the value of an expression goes. */
export const SQL_HOLE = "\uFFFC";

/** A number or a `?`, as a literal or in a same-file `const`; a hole for any other value. */
function valueText(node: AnyJsAstNode, model: SemanticModel): string {
  const value = resolveConst(node, model, { strip: bareValue });
  const literal = /^(["'`]?)\s*(\d+|\?)\s*\1$/.exec(value?.text.trim() ?? "");
  return literal?.[2] ?? SQL_HOLE;
}

/**
 * The SQL that a runSuiteQL call's literals, templates and `+` build, as it is at run time,
 * with `SQL_HOLE` for each value that is not known. Unlike `staticSuiteql`, it also reads a
 * query with interpolated or concatenated values, and joins the parts of a split one.
 */
export function suiteqlText(
  call: JsCallExpression,
  model: SemanticModel,
): string {
  let text = "";
  const pending = [queryExpression(call, model)];
  while (pending.length > 0) {
    const next = pending.pop();
    if (!next) continue;
    if (next.kind === "JS_STRING_LITERAL_EXPRESSION")
      text += decodeEscapes(unquote(next.text));
    else if (next.kind === "JS_TEMPLATE_CHUNK_ELEMENT")
      text += decodeEscapes(next.text);
    else if (next.kind === "JS_TEMPLATE_ELEMENT")
      pending.push((next as JsTemplateElement).expression);
    else if (next.kind === "JS_PARENTHESIZED_EXPRESSION")
      pending.push(...next.children());
    else if (isPlus(next)) pending.push(next.right, next.left);
    else if (isUntaggedTemplate(next))
      pending.push(...[...(next as JsTemplateExpression).elements].reverse());
    else text += valueText(next, model);
  }
  return text;
}
