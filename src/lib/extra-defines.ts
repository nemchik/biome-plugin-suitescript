import type { AnyJsAstNode, JsCallExpression } from "@biomejs/runtime/plugin";
import { descendants, isFunction } from "./ast.ts";
import { classify } from "./classify.ts";
import { isDefineCall, parseDefine } from "./define.ts";
import { entryPointFindings } from "./entry-point-findings.ts";
import type { SplitFinding } from "./split.ts";
import { rootItems } from "./tags.ts";

/** A `define()` call after the file's first: noMultipleDefine's, or noNestedDefineInScript's when unrunnable. */
export interface ExtraDefine extends SplitFinding {
  node: JsCallExpression;
}

/**
 * The path from a `define()` statement directly in a factory's function body up to the
 * file's root, nearest first: the statement, the body's statement list, the body, the
 * factory, the outer call's arguments, the outer call, its statement and the root's
 * item list. Nodes have no stable identity, so the shape is matched by kind.
 */
const NESTED_PATH = [
  "JS_EXPRESSION_STATEMENT",
  "JS_STATEMENT_LIST",
  "JS_FUNCTION_BODY",
  ["JS_FUNCTION_EXPRESSION", "JS_ARROW_FUNCTION_EXPRESSION"],
  "JS_CALL_ARGUMENT_LIST",
  "JS_CALL_ARGUMENTS",
  "JS_CALL_EXPRESSION",
  "JS_EXPRESSION_STATEMENT",
  ["JS_MODULE_ITEM_LIST", "JS_STATEMENT_LIST"],
];

/**
 * The outer `define()` when `call` is a statement directly in the function body of a
 * `define()` factory that is itself a top-level statement; undefined otherwise.
 */
function outerDefine(call: JsCallExpression): JsCallExpression | undefined {
  const up = [...call.ancestors()];
  const matches = NESTED_PATH.every((kinds, i) => {
    const kind = up[i]?.kind;
    return kind !== undefined && [kinds].flat().includes(kind);
  });
  if (!matches || up.length !== NESTED_PATH.length + 1) return undefined;
  const outer = up[6];
  return isDefineCall(outer) ? outer : undefined;
}

/** Whether `node` holds a `return` of its own function: one outside any function or class member below it. */
function returns(node: AnyJsAstNode): boolean {
  if (node.kind === "JS_RETURN_STATEMENT") return true;
  if (isFunction(node) || node.kind.endsWith("_CLASS_MEMBER")) return false;
  return node.children().some(returns);
}

/**
 * Whether the factory statement around a nested `define()` always runs when the
 * factory does: no statement before it can return. Nodes have no stable identity, so
 * the statement is found among its siblings by its text; an identical statement
 * earlier in the body is the same `define`, and stops the search as early.
 */
function alwaysRuns(statement: AnyJsAstNode): boolean {
  for (const sibling of statement.parent?.children() ?? []) {
    if (sibling.text === statement.text) return true;
    if (returns(sibling)) return false;
  }
  return false;
}

/**
 * Whether a later `define()` makes the file unrunnable. Verified in
 * docs/verification/results/compiled-entry-point-shapes.md (q3b, 2026.2): the file
 * declares a server `@NScriptType`; the later `define` is an anonymous (no module id)
 * `define([...], factory)` written as a statement directly in the function body of the
 * file's first `define`, a top-level statement, with no statement before it that can
 * return, so it runs every time that factory runs. NetSuite creates the script record, and every run fails with "Mismatched
 * anonymous define() module" before the entry point is called. A failure while loading
 * verified for one server script type counts for every server script type (ADR 0016).
 * When the first `define` returns no entry point of its declared type, NetSuite refuses
 * the record instead, which requireEntryPoint reports: that file is not reported here
 * too, so `minimal` reports it once.
 */
function unrunnable(call: JsCallExpression, esModule: boolean): boolean {
  if (esModule) return false;
  const def = parseDefine(call);
  if (!def || def.id) return false;
  const outer = outerDefine(call);
  if (!outer || !parseDefine(outer)) return false;
  const statement = call.parent;
  if (!statement || !alwaysRuns(statement)) return false;
  const file = classify(outer);
  return (
    file.firstDefine &&
    !!file.declaredServerType &&
    !entryPointFindings(outer).some((f) => f.unrunnable)
  );
}

/**
 * Every `define()` call after the file's first, in source order, and whether it makes
 * the file unrunnable (`unrunnable`). The others stay with noMultipleDefine, since
 * none is verified to: a client script or a script with an implied type; a library
 * (never tested); a later `define` inside a function (it runs only if called, never
 * tested), inside an `if` or any other statement, after a statement that can return, or
 * with a module id; a second
 * top-level `define` (NetSuite runs the file, unrunnable-entry-scripts.md); and any
 * `define` in an ES module source (a top-level `import` or `export`), whose build wraps
 * the file in a `define` of its own, a shape not deployed.
 */
export function extraDefines(root: AnyJsAstNode): ExtraDefine[] {
  const defines = [...descendants(root)].filter(isDefineCall);
  if (defines.length < 2) return [];
  const esModule = rootItems(root).some(
    (i) => i.kind === "JS_IMPORT" || i.kind === "JS_EXPORT",
  );
  return defines
    .slice(1)
    .map((node) => ({ node, unrunnable: unrunnable(node, esModule) }));
}
