import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledObject, calleeText } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { requestHeaders } from "../lib/headers.ts";
import { propertyKeyName } from "../lib/options.ts";
import { tracedReceiver } from "../lib/traced-object.ts";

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
// through `https.requestSuitelet` (docs/verification/results/https-blocked-headers.md),
// `https.get` (docs/verification/results/https-get-headers-harmless.md,
// https-get-headers-host-length.md, https-get-headers-chunked.md), `https.request`
// with method GET (docs/verification/results/https-request-headers-harmless.md,
// https-request-headers-host-length.md, https-request-headers-chunked.md) and `https.post`,
// `https.put` and `https.delete`
// (docs/verification/results/https-post-put-delete-headers.md): the seven
// headers above never reached the target and nothing threw. Oracle's list also names
// JSESSIONID, but our value reached the target unchanged through the first three (C-048;
// not sent with the others), so it is not reported. The `.promise` forms and the other
// methods are untested.
// Only an `https` traced to N/https is checked: Node's own has the same name (#390, ADR 0005).
export const noBlockedHttpsHeader = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    if (calledObject(node) !== "https") return;
    if (!/^https\.\w+(\.promise)?$/.test(calleeText(node))) return;
    const blocked = requestHeaders(node).filter((member) =>
      BLOCKED.has(propertyKeyName(member)?.toLowerCase() ?? ""),
    );
    // Traced last, since most calls set none.
    if (blocked.length === 0 || tracedReceiver(node, model) !== "N/https")
      return;
    for (const member of blocked) {
      registerDiagnostic(
        member,
        "error",
        `NetSuite discards the ${propertyKeyName(member)} header set in an N/https request.`,
      );
    }
  },
});
