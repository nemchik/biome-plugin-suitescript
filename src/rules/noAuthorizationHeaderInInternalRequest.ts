import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledObject, calleeText } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { requestHeaders } from "../lib/headers.ts";
import { propertyKeyName } from "../lib/options.ts";

const INTERNAL =
  /^https\.(requestRestlet|requestSuitelet|requestSuiteTalkRest)(\.promise)?$/;

// Oracle (https.requestRestlet, requestSuitelet, requestSuiteTalkRest): "Sends an
// HTTPS request to a RESTlet and returns the response. Authentication headers are
// automatically added." (the type definitions in N/https.d.ts say the same) and the error SSS_AUTHORIZATION_HEADER_NOT_ALLOWED: "The
// authorization header is set."
export const noAuthorizationHeaderInInternalRequest = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    if (calledObject(node) !== "https") return;
    if (!INTERNAL.test(calleeText(node))) return;
    for (const member of requestHeaders(node)) {
      const name = propertyKeyName(member);
      if (name?.toLowerCase() === "authorization") {
        registerDiagnostic(
          member,
          "error",
          "Do not set an Authorization header; NetSuite adds authentication to internal requests.",
        );
      }
    }
  },
});
