import type {
  AnyJsAstNode,
  JsCallExpression,
  JsTemplateElement,
  JsTemplateExpression,
  SemanticModel,
} from "@biomejs/runtime/plugin";
import { calledFunction, calledOn, calleeText } from "./ast.ts";
import {
  bareValue,
  bindingOf,
  constInitializer,
  declarationOf,
  isGivenOnce,
  resolveConst,
} from "./bindings.ts";
import { perNode } from "./file.ts";
import {
  callArguments,
  optionsObject,
  propertyValue,
  unquote,
} from "./options.ts";
import { pathRead } from "./parameter-read.ts";
import { decodeEscapes, isPlus, isUntaggedTemplate } from "./strings.ts";
import { isStaticString } from "./suitescript.ts";
import { isOwnObject } from "./traced-object.ts";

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

/**
 * A quoted string or a quoted name (captured), or a comment. One that does not end goes on to
 * the end of the query, so nothing after it is reported: what NetSuite does with it is
 * unverified, or an unknown value holds its other quote. Looking for the end from each start
 * would also take the square of the query's length. A string with a doubled quote is matched
 * as two.
 */
const NOT_CODE =
  /('[^']*(?:'|$)|"[^"]*(?:"|$))|--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/g;

/**
 * `suiteqlText` with `''` for each quoted string and quoted name and a space for each
 * comment, so that a word or a parenthesis in one is not taken for SQL. Every rule that reads
 * a call's SQL this way shares the answer.
 */
export const suiteqlCode = perNode(
  (call: JsCallExpression, model: SemanticModel): string =>
    suiteqlText(call, model).replace(NOT_CODE, (_, quoted) =>
      quoted ? "''" : " ",
    ),
);

/** A function or a class, by the kind of its node. */
const FUNCTION_OR_CLASS = /^JS_(ARROW_FUNCTION|FUNCTION|CLASS)_/;

/** Whether `node` is a function or a class of this file, by its name or through variables. */
function isDeclaredHere(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
): boolean {
  const read = pathRead(node, model, bareValue);
  if (!read || read.fn || read.path.length > 0) return false;
  const declared = bindingOf(read.start, model);
  // A parameter's name is no function, but the name of `x => ...` has the function as parent.
  const parent = declared?.syntax().parent?.kind;
  if (
    !FUNCTION_OR_CLASS.test(read.start.kind) &&
    !(parent && /^JS_(FUNCTION|CLASS)_/.test(parent))
  )
    return false;
  return [
    ...read.through.map((t) => t.binding),
    ...(declared ? [declared] : []),
  ].every((binding) => isGivenOnce(binding, model));
}

/**
 * Whether a runSuiteQL call is surely of the project's own object, function or class, which
 * may change the query or page by itself.
 */
export function callsOwnSuiteql(
  call: JsCallExpression,
  model: SemanticModel,
): boolean {
  const object = calledOn(call);
  return isOwnObject(object, model) || isDeclaredHere(object, model);
}
