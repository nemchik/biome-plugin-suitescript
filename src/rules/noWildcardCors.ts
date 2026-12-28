import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { owasp, type RuleData } from "../../scripts/sources.ts";
import { defineRule } from "../lib/file.ts";
import { headerCall } from "../lib/headers.ts";
import { stringValue } from "../lib/options.ts";

// Oracle's OWASP skill: "Setting `Access-Control-Allow-Origin: *` allows any
// website to make cross-origin requests to the RESTlet, enabling data theft from
// authenticated sessions", and "Use explicit CORS origin allowlist (never `*`)".
// ADR 0013: `error`, at the OWASP skill's level for wildcard CORS (OSCP-035, High).
export const noWildcardCors = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    const header = headerCall(node);
    if (
      header?.name === "access-control-allow-origin" &&
      stringValue(header.value) === "*"
    ) {
      registerDiagnostic(
        header.value ?? node,
        "error",
        "Do not allow every origin with Access-Control-Allow-Origin: *; list the allowed origins.",
      );
    }
  },
});

export default {
  cases: [
    ["r-server.js", 1],
    ["matrix-split-after-dot.js", 1],
  ],
  description: "No `Access-Control-Allow-Origin: *` response header",
  preset: "recommended",
  sources: [owasp()],
} satisfies RuleData;
