import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { MODULES } from "../lib/modules.ts";
import { inSuiteScriptModule } from "../lib/suitescript.ts";

// Tier 0: docs/adr/0006-suitescript-globals-have-two-opposite-loading-styles.md.
// `log` and `util` are globals in SuiteScript 2.1 ("NetSuite loads the log Object
// by default for all script types. You do not need to load it manually."), so
// neither needs loading. Verified (2026.2, C-001): both globals exist and equal the
// N/log and N/util modules in a RESTlet, a Suitelet, a Map/Reduce, a Scheduled, a User
// Event, a Workflow Action and a client script (docs/verification/results/
// globals-log-util.md, globals-log-util-suitelet.md, globals-log-util-mapreduce.md,
// globals-log-util-scheduled.md, globals-log-util-userevent.md,
// globals-log-util-entry-points.md, client-globals-and-record-id.md); C-001 treats it
// as verified for every script type.
// requireLogModule is the style that wants N/log loaded.
const GLOBALS = ["log", "util"];
const ALIASES = new Map(
  Object.entries(MODULES)
    .filter(([, identifier]) => !GLOBALS.includes(identifier))
    .map(([name, identifier]) => [identifier, name]),
);

// Reports `record.load()` when `record` resolves to no binding, meaning the
// module was never added to `define()` or imported. Locals that shadow the
// name resolve to a binding and are left alone.
export const noMissingModules = defineRule({
  query: ast("JS_REFERENCE_IDENTIFIER", { semantic: true }),
  run(node, { model }) {
    const module = ALIASES.get(node.text);
    if (!module || model.binding(node)) return;
    const member = node.parent?.parent;
    if (
      member?.kind !== "JS_STATIC_MEMBER_EXPRESSION" ||
      member.children()[0]?.text !== node.text
    )
      return;
    if (!inSuiteScriptModule(node)) return;
    registerDiagnostic(
      node,
      "error",
      `'${node.text}' is used but ${module} is not loaded.`,
    );
  },
});
