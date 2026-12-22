import {
  type AnyJsAstNode,
  ast,
  defineRule,
  registerDiagnostic,
} from "@biomejs/runtime/plugin";
import { dependencies } from "../lib/biome-modules.ts";
import { parseDefine } from "../lib/define.ts";

// Tier 1, Oracle's upgrade skill: validation check #16 in its SKILL.md, "Reserved
// word conflicts: Variables named `log`, `util`, `error` shadowing SS2.1 modules",
// rated Medium ("code will work but is not idiomatic SS2.1"), so `warn` (ADR 0013).
// Its breaking-changes reference adds that this "can break logging or utility
// calls"; verifications in a RESTlet, a Suitelet, a Map/Reduce (every stage), a
// Scheduled, a User Event (every entry point), a Workflow Action and a client script
// show nothing fails on upload or at runtime, the binding only hides the global in
// its scope (docs/verification/results/globals-shadowing.md,
// globals-shadowing-suitelet.md, globals-log-util-mapreduce.md,
// globals-log-util-scheduled.md, globals-log-util-userevent.md,
// globals-log-util-entry-points.md, globals-shadowing-client.md; C-001, which the
// maintainer treats as verified for every script type), so the message names that
// hazard and not a failure.
// `log` and `util` are SuiteScript 2.1 globals. The one allowed binding is the
// module they come from: N/log as `log`, N/util as `util`. `error` is not listed
// because preferMatchingModuleNames names the N/error identifier `error`.
const GLOBALS: Record<string, string> = { log: "N/log", util: "N/util" };

function isModuleBinding(node: AnyJsAstNode, module: string): boolean {
  const ancestors = node.ancestors();
  for (const ancestor of ancestors) {
    if (ancestor.kind === "JS_CALL_EXPRESSION") {
      const def = parseDefine(ancestor);
      if (!def) continue;
      const index = def.params.findIndex((p) => p?.text === node.text);
      const isParameter = ancestors.some(
        (a) => a.kind === "JS_FORMAL_PARAMETER",
      );
      const name = def.elements[index]?.text.slice(1, -1);
      return isParameter && index >= 0 && name === module;
    }
    if (ancestor.kind === "JS_IMPORT") {
      return dependencies(ancestor).some((d) => d.name === module);
    }
  }
  return false;
}

export const noGlobalShadowing = defineRule({
  query: ast("JS_IDENTIFIER_BINDING"),
  run(node) {
    const module = Object.hasOwn(GLOBALS, node.text)
      ? GLOBALS[node.text]
      : undefined;
    if (module && !isModuleBinding(node, module)) {
      registerDiagnostic(
        node,
        "warning",
        `'${node.text}' hides the global ${node.text} in its scope; rename it.`,
      );
    }
  },
});
