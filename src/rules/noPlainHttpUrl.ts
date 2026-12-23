import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calleeText } from "../lib/ast.ts";

// Tier 1, OWASP skill (06-cryptography-data-protection.md, "Data in Transit"): "All external
// communications must use HTTPS", with an https.post to an http:// URL as its bad sample; the
// SAFE guide (05-security-privacy.md) says "HTTPS only" too. Tier 3, Oracle help, N/https
// (section_4418229131): the module "does not allow the HTTP protocol". Verified
// (2026.2, a RESTlet, docs/verification/results/https-plain-http-url.md, C-054): https.get, post
// and request throw SSS_INVALID_URL for one, so the OWASP sample would not send its request. The
// other methods and the `.promise` forms are unverified.
export const noPlainHttpUrl = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    if (!/^https\.[a-zA-Z]+(\.promise)?$/.test(calleeText(node))) return;
    const options = node.arguments?.children()[0]?.children()[0];
    if (options?.kind !== "JS_OBJECT_EXPRESSION") return;
    for (const member of options.children()[0]?.children() ?? []) {
      const [name, value] = member.children();
      if (
        name?.text === "url" &&
        value?.kind === "JS_STRING_LITERAL_EXPRESSION" &&
        /^['"]http:\/\//i.test(value.text)
      ) {
        registerDiagnostic(
          value,
          "error",
          "N/https does not allow http:// URLs.",
        );
      }
    }
  },
});
