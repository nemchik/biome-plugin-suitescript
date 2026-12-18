import {
  type AnyJsAstNode,
  ast,
  defineRule,
  registerDiagnostic,
} from "@biomejs/runtime/plugin";
import { descendants } from "../lib/script-side.ts";
import { V1_NAME } from "../lib/suitescript.ts";
import { FILE_ROOTS, fileComments, findTag, rootItems } from "../lib/tags.ts";

// Tier 1, Oracle's upgrade skill (`netsuite-suitescript-upgrade/SKILL.md`), "Detection
// Algorithm": "2. If no @NApiVersion found: -> Scan for define() or require() wrapper ->
// If absent: Likely SS1.0 -> Scan for nlapi*/nlobj* function calls -> If present:
// CONFIRMED SS1.0", and its "Version Classification": "SS1.0 | Global `nlapi*`/`nlobj*`,
// no `define()`, no `@NScriptType`".
// Tier 3, Oracle's "Transitioning To SuiteScript 2.1" page: support for "SuiteScript 1.0
// ... is expected to be removed in NetSuite 2028.2".
//
// So a file with no `@NApiVersion` tag, no top-level `define()` or `require()` wrapper and
// no ES `import` or `export`, that references an `nlapi*` or `nlobj*` global, is reported
// once, on the first such reference, as a SuiteScript 1.0 script. A file tagged
// `@NApiVersion 1.0` is `noOldApiVersion`'s. `noSuiteScript1Api` still reports each 1.0
// call, in these files and in 2.x files. `require()` counts as a wrapper because the skill
// names it, and `export` because a 1.0 script can't be an ES module.
//
// Tier 0, ADR 0013: `warn`, in `recommended`, as `noOldApiVersion` is for
// `@NApiVersion 1.0`, although the skill rates SS1.0 Critical: the code still runs until
// 2028.2, and a legacy project sees every file left to upgrade without failing CI.
const WRAPPERS = new Set(["define", "require"]);

function hasWrapperOrModuleSyntax(root: AnyJsAstNode): boolean {
  return rootItems(root).some((item) => {
    if (item.kind === "JS_IMPORT" || item.kind === "JS_EXPORT") return true;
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

export const noUntaggedSuiteScript1 = defineRule({
  query: ast(...FILE_ROOTS),
  run(root) {
    if (hasWrapperOrModuleSyntax(root)) return;
    const reference = firstV1Reference(root);
    if (!reference) return;
    if (findTag(fileComments(root), "NApiVersion")) return;
    registerDiagnostic(
      reference,
      "warning",
      `This untagged file uses '${reference.text}' with no define(), require() or import: it is a SuiteScript 1.0 script, removed in NetSuite 2028.2. Upgrade it to SuiteScript 2.1 with Oracle's netsuite-suitescript-upgrade agent skill (https://github.com/oracle/netsuite-suitecloud-sdk/tree/master/packages/agent-skills/netsuite-suitescript-upgrade).`,
    );
  },
});
