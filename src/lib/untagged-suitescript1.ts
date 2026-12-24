// Whether a file is an untagged SuiteScript 1.0 script: noUntaggedSuiteScript1 reports
// the file once, and noSuiteScript1Api reports nothing in it.
import { type AnyJsAstNode, nodeKinds } from "@biomejs/runtime/plugin";
import { hasModuleSyntax } from "./biome-modules.ts";
import { perFile } from "./file.ts";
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

export const REFERENCE_NODES = nodeKinds("JS_REFERENCE_IDENTIFIER");

function firstV1Reference(root: AnyJsAstNode): AnyJsAstNode | undefined {
  return root
    .descendants(REFERENCE_NODES)
    .find((node) => V1_NAME.test(node.text));
}

/**
 * The first bare `nlapi*` or `nlobj*` name in the file around a node, when that is an
 * untagged SuiteScript 1.0 script: a file with no `@NApiVersion` tag, no top-level
 * `define()` or `require()` wrapper and no ES `import` or `export`. Undefined for any
 * other file.
 */
export const untaggedV1Reference = perFile((root) => {
  if (hasModuleSyntax(root) || hasWrapper(root)) return undefined;
  const reference = firstV1Reference(root);
  if (!reference || findTag(fileComments(root), "NApiVersion"))
    return undefined;
  return reference;
});
