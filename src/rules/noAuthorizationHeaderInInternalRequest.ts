import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledObject, calleeText } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { requestHeaders } from "../lib/headers.ts";
import { propertyKeyName } from "../lib/options.ts";
import { tracedReceiver } from "../lib/traced-object.ts";

const INTERNAL =
  /^https\.(requestRestlet|requestSuitelet|requestSuiteTalkRest)(\.promise)?$/;

// Oracle (https.requestRestlet, requestSuitelet, requestSuiteTalkRest): "Sends an
// HTTPS request to a RESTlet and returns the response. Authentication headers are
// automatically added." (the type definitions in N/https.d.ts say the same) and the error SSS_AUTHORIZATION_HEADER_NOT_ALLOWED: "The
// authorization header is set."
// Only an `https` traced to N/https is checked: Node's own has the same name (#390, ADR 0005).
export const noAuthorizationHeaderInInternalRequest = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    if (calledObject(node) !== "https") return;
    if (!INTERNAL.test(calleeText(node))) return;
    const set = requestHeaders(node).filter(
      (member) => propertyKeyName(member)?.toLowerCase() === "authorization",
    );
    // Traced last, since most calls set none.
    if (set.length === 0 || tracedReceiver(node, model) !== "N/https") return;
    for (const member of set) {
      registerDiagnostic(
        member,
        "error",
        "Do not set an Authorization header; NetSuite adds authentication to internal requests.",
      );
    }
  },
});
