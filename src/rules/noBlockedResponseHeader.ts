import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledMember, calleeText } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { headerCall } from "../lib/headers.ts";

const BLOCKED = new Set([
  "allow",
  "content-location",
  "content-md5",
  "content-range",
  "date",
  "location",
  "proxy-authenticate",
  "public-key-pins",
  "public-key-pins-report-only",
  "retry-after",
  "server",
  "strict-transport-security",
  "upgrade-insecure-requests",
  "warning",
  "www-authenticate",
]);

// Oracle (N/https, HTTPS Header Information): "certain headers cannot be set
// manually when interacting with the https.ServerResponse Objects sent by
// Suitelets. If a script attempts to set values for any of these headers, the
// system throws an SSS_INVALID_HEADER error." The OWASP skill sets
// Strict-Transport-Security on a Suitelet (C-018); a Suitelet probe (2026.2)
// shows it throws SSS_INVALID_HEADER like `Server`, and the platform sends its
// own HSTS header (docs/verification/results/suitelet-hsts-header.md), so it
// stays on the list. Only calls on a receiver named like a response are checked.
export const noBlockedResponseHeader = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    if (!calledMember(node)?.toLowerCase().endsWith("header")) return;
    if (!/response\.(setHeader|addHeader)$/i.test(calleeText(node))) return;
    const header = headerCall(node);
    if (header && BLOCKED.has(header.name)) {
      registerDiagnostic(
        header.nameNode,
        "error",
        `A Suitelet cannot set the ${header.name} header; NetSuite throws SSS_INVALID_HEADER.`,
      );
    }
  },
});
