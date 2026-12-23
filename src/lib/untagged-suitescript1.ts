// Whether a file is an untagged SuiteScript 1.0 script: noUntaggedSuiteScript1 reports
// the file once, and noSuiteScript1Api reports nothing in it.
import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { descendants } from "./ast.ts";
import { hasModuleSyntax } from "./biome-modules.ts";
import { V1_NAME } from "./suitescript.ts";
import { fileComments, findTag, rootItems } from "./tags.ts";

// Also a `define` of the file's own, which may be NetSuite's (hasOwnDefine).
const WRAPPERS = new Set(["define", "require"]);

function hasWrapper(root: AnyJsAstNode): boolean {
  return rootItems(root).some((item) => {
    if (item.kind !== "JS_EXPRESSION_STATEMENT") return false;
    const call = item.children()[0];
    return (
      call?.kind === "JS_CALL_EXPRESSION" &&
      WRAPPERS.has(call.callee?.text ?? "")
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
  if (hasModuleSyntax(root) || hasWrapper(root)) return undefined;
  const reference = firstV1Reference(root);
  if (!reference || findTag(fileComments(root), "NApiVersion"))
    return undefined;
  return reference;
}
