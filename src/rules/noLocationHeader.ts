import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { owasp, type RuleData } from "../../scripts/sources.ts";
import { defineRule } from "../lib/file.ts";
import { headerCall } from "../lib/headers.ts";
import { isStaticString } from "../lib/suitescript.ts";

// Tier 0: docs/adr/0005-guessing-rules-are-in-no-preset.md.
// Oracle's OWASP skill: "SAFE: use the documented redirect module instead of
// writing raw headers", because an unvalidated value in a response header can
// split the response. LOW CONFIDENCE, so no preset includes it: the value may
// have been validated, and the skill's references still set Location after
// sanitising it.
// ADR 0013: `error`, at the OWASP skill's level for header injection (OSCP-003,
// High); still in no preset.
export const noLocationHeader = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    const header = headerCall(node);
    if (
      header?.name === "location" &&
      header.value &&
      !isStaticString(header.value)
    ) {
      registerDiagnostic(
        header.value,
        "error",
        "Use N/redirect instead of writing a Location header from a variable.",
      );
    }
  },
});

export default {
  cases: [["r-server.js", 1]],
  description: "No `Location` header built from a variable; use `N/redirect`",
  preset: {
    optIn:
      "the value may already be validated, and the skill's references still set `Location` after sanitising it",
  },
  sources: [owasp()],
  tierZero: ["0005-guessing-rules-are-in-no-preset"],
} satisfies RuleData;
