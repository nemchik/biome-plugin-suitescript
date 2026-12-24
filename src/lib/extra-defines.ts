import type { AnyJsAstNode, JsCallExpression } from "@biomejs/runtime/plugin";
import { descendants, fileRoot } from "./ast.ts";
import { hasModuleSyntax } from "./biome-modules.ts";
import { classify } from "./classify.ts";
import { isDefineCall, parseDefine } from "./define.ts";
import { entryPointFindings } from "./entry-point-findings.ts";
import { mayExit } from "./module-scope.ts";
import type { SplitFinding } from "./split.ts";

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

/** Where the outer `define()` call sits in NESTED_PATH. */
const OUTER_CALL = NESTED_PATH.indexOf("JS_CALL_EXPRESSION");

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
  const outer = up[OUTER_CALL];
  return isDefineCall(outer) ? outer : undefined;
}

/**
 * Whether the factory statement around a nested `define()` always runs when the
 * factory does: no statement before it can leave it (mayExit). Nodes have no stable
 * identity, so the statement is found among its siblings by its text; an identical
 * statement earlier in the body is the same `define`, and stops the search as early.
 */
function alwaysRuns(statement: AnyJsAstNode): boolean {
  for (const sibling of statement.parent?.children() ?? []) {
    if (sibling.text === statement.text) return true;
    if (mayExit(sibling)) return false;
  }
  return false;
}

/**
 * Whether a later `define()` makes the file unrunnable: the shape verified in
 * docs/verification/results/compiled-entry-point-shapes.md (q3b, 2026.2), where
 * NetSuite creates the record and every run fails with "Mismatched anonymous define()
 * module". The file declares a server `@NScriptType` (a failure while loading counts
 * for every server type, ADR 0016); the later call is `define([], factory)`, with an
 * empty dependency array, written as a statement directly in the body of the file's
 * first `define`, a top-level statement. Inferred from q3b, not tested: a `function`
 * factory as well as an arrow (the same call), and statements before it that cannot
 * return or throw (q3b's inner `define` was the first statement). A non-empty inner
 * array waits on a hand check.
 * When requireEntryPoint reports the first `define` (NetSuite refuses the record), the
 * later one stays with noMultipleDefine, so `minimal` reports the file once.
 */
function unrunnable(call: JsCallExpression, esModule: boolean): boolean {
  if (esModule) return false;
  const def = parseDefine(call);
  if (!def || def.id || def.elements.length) return false;
  // A variable holding the array is not the verified literal `[]`.
  if (def.deps.parent?.kind !== "JS_CALL_ARGUMENT_LIST") return false;
  const outer = outerDefine(call);
  if (!outer || !parseDefine(outer)) return false;
  const statement = call.parent;
  if (!statement || !alwaysRuns(statement)) return false;
  const file = classify(outer);
  return (
    file.firstDefine &&
    !!file.declaredServerType &&
    !entryPointFindings(fileRoot(outer)).some((f) => f.unrunnable)
  );
}

/**
 * Every global `define()` call after the file's first, in source order, and whether it
 * makes the file unrunnable (`unrunnable`, the verified shape above). Every other one
 * stays with noMultipleDefine: none is verified to make the file unrunnable.
 */
export function extraDefines(root: AnyJsAstNode): ExtraDefine[] {
  const defines = [...descendants(root)].filter(isDefineCall);
  if (defines.length < 2) return [];
  const esModule = hasModuleSyntax(root);
  return defines
    .slice(1)
    .map((node) => ({ node, unrunnable: unrunnable(node, esModule) }));
}
