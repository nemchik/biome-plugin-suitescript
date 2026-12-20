import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { dependencies } from "../lib/biome-modules.ts";

// Tier 0: docs/adr/0005-guessing-rules-are-in-no-preset.md, docs/adr/0006-suitescript-globals-have-two-opposite-loading-styles.md.
// Opt-in style: use the global `log` instead of loading N/log. Oracle's help
// center says "NetSuite loads the log Object by default for all script types. You
// do not need to load it manually", which is what this rule follows. It is the
// opposite of requireLogModule, so enable only one of them. (The upgrade skill
// says the global exists but loading is recommended, which requireLogModule
// follows; the learning skill says it is not global and loses. Verified (2026.2, C-001):
// the global exists and equals N/log in a RESTlet, a Suitelet, a Map/Reduce, a
// Scheduled, a User Event, a Workflow Action and a client script, and C-001 treats it
// as verified for every script type (docs/verification/results/globals-log-util.md,
// globals-log-util-suitelet.md, globals-log-util-mapreduce.md,
// globals-log-util-scheduled.md, globals-log-util-userevent.md,
// globals-log-util-entry-points.md, client-globals-and-record-id.md).) Logging in a client script attached to a form is
// ignored either way; see noClientLog.
export const noLogModule = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_IMPORT"),
  run(node) {
    for (const { nameNode, name } of dependencies(node)) {
      if (nameNode && name === "N/log") {
        registerDiagnostic(
          nameNode,
          "warning",
          "Use global log instead of the N/log module.",
        );
      }
    }
  },
});
