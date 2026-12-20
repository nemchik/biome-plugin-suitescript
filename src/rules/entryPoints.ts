import {
  type AnyJsAstNode,
  ast,
  defineRule,
  registerDiagnostic,
} from "@biomejs/runtime/plugin";
import { esExportNames, importsNetSuite } from "../lib/biome-modules.ts";
import { parseDefine } from "../lib/define.ts";
import { amdReturnedNames, mayExportEntryPoints } from "../lib/entry-points.ts";
import { declaredProblems, inferredProblems } from "../lib/inference.ts";
import { typeWithNoEntryPoint } from "../lib/missing-entry-point.ts";
import { declaredType } from "../lib/script-side.ts";
import type { ScriptType } from "../lib/script-types.ts";

// Checks the entry points a module returns against its script type. With a valid
// @NScriptType the declared type wins: entry points it does not support, or a
// missing required one, are reported (spec #192, user stories 59 and 60). Without
// one, the type is inferred from the entry points, which must belong to one type
// and include its required ones; modules that return no distinctive entry point
// (libraries) are ignored. Entry points that can't be read statically are skipped,
// and so is a module that lists `exports` or `module` (compiled ES modules set entry
// points there, and NetSuite reads them: unrunnable-entry-scripts.md).
// Split for `minimal` (#257): a `define` script that returns none of its declared
// type's entry points is requireEntryPoint's (the first `define` only) for the types
// where NetSuite is verified to refuse its record (src/lib/missing-entry-point.ts); this
// rule keeps the other types.
export const entryPoints = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_MODULE"),
  run(node) {
    let names: string[] | undefined;
    let reportOn: AnyJsAstNode = node;
    let declared: ScriptType | undefined;
    if (node.kind === "JS_CALL_EXPRESSION") {
      const def = parseDefine(node);
      if (!def || mayExportEntryPoints(def) || typeWithNoEntryPoint(node))
        return;
      names = amdReturnedNames(def);
      declared = declaredType(node);
    } else {
      // AMD files parse as modules too, and export nothing; so do ES modules with
      // only a default export, which can't be read statically. Without a declared
      // type, only an ES module that imports N/ modules is a script.
      names = esExportNames(node);
      declared = names.length ? declaredType(node) : undefined;
      if (!names.length || (!declared && !importsNetSuite(node))) return;
      reportOn =
        node.children().find((c) => c.kind === "JS_MODULE_ITEM_LIST") ?? node;
    }
    if (!names) return;
    const problems = declared
      ? declaredProblems(declared.name, names)
      : inferredProblems(names);
    for (const message of problems) {
      registerDiagnostic(reportOn, "error", message);
    }
  },
});
