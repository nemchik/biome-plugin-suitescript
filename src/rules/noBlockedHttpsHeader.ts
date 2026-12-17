import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import {
  objectMembers,
  optionsObject,
  propertyKeyName,
  propertyValue,
} from "../lib/options.ts";

const BLOCKED = new Set([
  "connection",
  "content-length",
  "host",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "via",
]);

// Oracle (N/https, General Blocked HTTPS Headers): "certain headers cannot be set
// manually when using N/https module methods. If a script attempts to set values
// for any of the following headers, the values are discarded."
// ADR 0013: `error`, because a discarded header is a silent no-op. Verified (2026.2)
// through `https.requestSuitelet` (docs/verification/results/https-blocked-headers.md):
// the seven headers above never reached the target and nothing threw. Oracle's list
// also names JSESSIONID, but our value reached the target unchanged (C-048), so it is
// not reported. `https.get`, `https.request` and the other methods are untested.
export const noBlockedHttpsHeader = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    if (!/^https\.\w+(\.promise)?$/.test(node.callee?.text ?? "")) return;
    const options = optionsObject(node);
    const headers = options && propertyValue(options, "headers");
    if (headers?.kind !== "JS_OBJECT_EXPRESSION") return;
    for (const member of objectMembers(headers)) {
      const name = propertyKeyName(member);
      if (name && BLOCKED.has(name.toLowerCase())) {
        registerDiagnostic(
          member,
          "error",
          `NetSuite discards the ${name} header set in an N/https request.`,
        );
      }
    }
  },
});
