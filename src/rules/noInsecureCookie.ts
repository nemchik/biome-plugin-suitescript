import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";
import { headerCall } from "../lib/headers.ts";
import { isStaticString } from "../lib/suitescript.ts";

// Tier 0: docs/adr/0005-guessing-rules-are-in-no-preset.md.
// Oracle's OWASP skill: "Cookies set without HttpOnly, Secure, and SameSite
// attributes are vulnerable to theft via XSS, interception over HTTP, and
// cross-site request forgery", and Suitelet cookies "must include security
// attributes". A Suitelet may set the header: a probe and a browser check
// (2026.2) show `setHeader` and `addHeader` Set-Cookie values reach the browser
// and are stored (docs/verification/results/suitelet-set-cookie.md, #39).
// LOW CONFIDENCE, so no preset includes it: only a Set-Cookie value built from
// literals or a call can be checked, and a call's text says nothing about the
// cookie it builds.
// ADR 0013: the skill rates it High (OSCP-008), so `error`.
export const noInsecureCookie = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    const header = headerCall(node);
    if (header?.name !== "set-cookie" || !header.value) return;
    if (
      !isStaticString(header.value) &&
      header.value.kind !== "JS_CALL_EXPRESSION"
    )
      return;
    const text = header.value.text;
    if (
      !/httponly/i.test(text) ||
      !/secure/i.test(text) ||
      !/samesite/i.test(text)
    ) {
      registerDiagnostic(
        header.value,
        "error",
        "Set-Cookie needs the HttpOnly, Secure and SameSite attributes.",
      );
    }
  },
});
