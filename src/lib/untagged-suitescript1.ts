// Whether a file is an untagged SuiteScript 1.0 script: noUntaggedSuiteScript1 reports
// the file once, and noSuiteScript1Api reports nothing in it.
import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { descendants } from "./ast.ts";
import { isDefineCall } from "./define.ts";
import { V1_NAME } from "./suitescript.ts";
import { fileComments, findTag, rootItems } from "./tags.ts";

function hasWrapperOrModuleSyntax(root: AnyJsAstNode): boolean {
  return rootItems(root).some((item) => {
    if (item.kind === "JS_IMPORT" || item.kind === "JS_EXPORT") return true;
    if (item.kind !== "JS_EXPRESSION_STATEMENT") return false;
    const call = item.children()[0];
    return (
      call?.kind === "JS_CALL_EXPRESSION" &&
      (call.callee?.text === "require" || isDefineCall(call))
    );
  });
}

function firstV1Reference(root: AnyJsAstNode): AnyJsAstNode | undefined {
  for (const node of descendants(root)) {
    if (node.kind === "JS_REFERENCE_IDENTIFIER" && V1_NAME.test(node.text)) {
      return node;
    }
  }
  return undefined;
}

/**
 * The first bare `nlapi*` or `nlobj*` name in an untagged SuiteScript 1.0 script: a file
 * with no `@NApiVersion` tag, no top-level `define()` or `require()` wrapper and no ES
 * `import` or `export`. Undefined for any other file.
 */
export function untaggedV1Reference(
  root: AnyJsAstNode,
): AnyJsAstNode | undefined {
  if (hasWrapperOrModuleSyntax(root)) return undefined;
  const reference = firstV1Reference(root);
  if (!reference || findTag(fileComments(root), "NApiVersion"))
    return undefined;
  return reference;
}
