import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calleeText } from "../lib/ast.ts";
import { optionsObject, propertyValue, stringValue } from "../lib/options.ts";

// Tier 1, OWASP skill (06-cryptography-data-protection.md, "Data in Transit"): "All external
// communications must use HTTPS", with an https.post to an http:// URL as its bad sample; the
// SAFE guide (05-security-privacy.md) says "HTTPS only" too. Tier 3, Oracle help, N/https
// (section_4418229131): the module "does not allow the HTTP protocol". That NetSuite refuses the
// URL is unverified, and the OWASP sample implies the request is sent (C-054).
export const noPlainHttpUrl = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    if (!/^https\.[a-zA-Z]+(\.promise)?$/.test(calleeText(node))) return;
    const options = optionsObject(node);
    const url = options && propertyValue(options, "url");
    if (url && /^http:\/\//i.test(stringValue(url) ?? "")) {
      registerDiagnostic(url, "error", "N/https does not allow http:// URLs.");
    }
  },
});
