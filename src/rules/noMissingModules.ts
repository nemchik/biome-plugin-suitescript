import {
  type AnyJsAstNode,
  ast,
  nodeKinds,
  registerDiagnostic,
} from "@biomejs/runtime/plugin";
import { moduleSource } from "../lib/biome-modules.ts";
import { classify } from "../lib/classify.ts";
import { defineRule } from "../lib/file.ts";
import { type GlobalModule, moduleOfGlobal } from "../lib/module-globals.ts";
import { stringValue } from "../lib/options.ts";
import { FILE_ROOTS } from "../lib/tags.ts";

// Tier 1, Oracle's upgrade skill: check #10 in its SKILL.md, "Missing module in define():
// Module used in code but not in dependency array", rated High. Biome's
// noUndeclaredVariables, which our configs turn on, reports every module name that is not
// also a global (docs/adr/0018-native-biome-rules-come-first.md), so this rule covers the
// three that are: `crypto`, which Biome takes for the browser's, and `log` and `util`,
// which NetSuite provides and our configs declare. Each module is reported once per file.
//
// N/crypto, `error`: verified (2026.2, docs/verification/results/
// server-globals-browser-node.md, server-globals-browser-node-suitelet.md), no `crypto`
// global exists in a RESTlet or a Suitelet, so the read throws. In a client script it is
// the browser's Web Crypto object, which has none of N/crypto's members. N/crypto is
// server-only by Oracle's "Supported Script Types" table (src/lib/module-script-types.ts;
// unverified). A use behind a check that `crypto` exists is reported too: the check is
// never true for N/crypto, so the code silently does nothing.
//
// N/log and N/util, `warn`. Tier 0: docs/adr/0019-preference-rules-say-why-they-exist.md,
// one answer, load the module. The upgrade skill: "`N/log` is globally available in SS2.1
// without importing, but explicitly including it in `define()` makes dependencies clearer
// and is recommended"; the SAFE guide (SKILL.md, #27): "you MUST import the `N/log`
// module". We apply the same to N/util. The SAFE guide and the learning skill also say
// `log` is not global, which is wrong. Verified (2026.2, C-001): both globals exist and
// equal their modules in a RESTlet, a Suitelet, a Map/Reduce, a Scheduled, a User Event, a
// Workflow Action and a client script (docs/verification/results/globals-log-util.md,
// globals-log-util-suitelet.md, globals-log-util-mapreduce.md,
// globals-log-util-scheduled.md, globals-log-util-userevent.md,
// globals-log-util-entry-points.md, client-globals-and-record-id.md); C-001 treats it as
// verified for every script type. The code works, so a file that loads the module
// anywhere, under any name, has named its dependency and is not reported.

/** The names a file reads, and what can name a module. */
const NAMING = nodeKinds(
  "JS_EXPORT",
  "JS_IMPORT",
  "JS_REFERENCE_IDENTIFIER",
  "JS_STRING_LITERAL_EXPRESSION",
);

/** Whether the file names `module` in a `define`, a `require` or an import that is not only of types. */
function names(nodes: AnyJsAstNode[], module: GlobalModule): boolean {
  return nodes.some((node) => {
    if (node.kind === "JS_STRING_LITERAL_EXPRESSION")
      return stringValue(node) === module;
    const source = moduleSource(node);
    return source?.name === module && !source.typeOnly;
  });
}

export const noMissingModules = defineRule({
  query: ast(...FILE_ROOTS, { semantic: true }),
  run(root, { model }) {
    // Most files bind all three names, so ask the model before walking the file.
    const unbound = [
      ...model.allGlobalReferences(),
      ...model.allUnresolvedReferences(),
    ].some((reference) => {
      const node = reference.syntax();
      return (
        node.kind === "JS_REFERENCE_IDENTIFIER" && moduleOfGlobal(node, model)
      );
    });
    if (!unbound) return;
    const nodes = [...root.descendants(NAMING)];
    const seen = new Set<string>();
    for (const node of nodes) {
      if (node.kind !== "JS_REFERENCE_IDENTIFIER" || seen.has(node.text))
        continue;
      const module = moduleOfGlobal(node, model);
      if (!module) continue;
      seen.add(node.text);
      const loaded = names(nodes, module);
      if (module !== "N/crypto") {
        if (!loaded)
          registerDiagnostic(
            node,
            "warning",
            `'${node.text}' is used but ${module} is not loaded.`,
          );
      } else if (classify(node).side === "client") {
        registerDiagnostic(
          node,
          "error",
          "'crypto' is used as N/crypto, which is server-only: a client script cannot load it. Do this in a server script.",
        );
      } else {
        registerDiagnostic(
          node,
          "error",
          loaded
            ? "'crypto' is used but N/crypto is not loaded under that name here."
            : "'crypto' is used but N/crypto is not loaded.",
        );
      }
    }
  },
});
