import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledObject, calleeText } from "../lib/ast.ts";
import { defineRule } from "../lib/file.ts";
import { optionsObject, propertyValue, stringValue } from "../lib/options.ts";
import { tracedReceiver } from "../lib/traced-object.ts";

// Tier 1, OWASP skill (06-cryptography-data-protection.md, "Data in Transit"): "All external
// communications must use HTTPS", with an https.post to an http:// URL as its bad sample; the
// SAFE guide (05-security-privacy.md) says "HTTPS only" too. Tier 3, Oracle help, N/https
// (section_4418229131): the module "does not allow the HTTP protocol". Verified
// (2026.2, a RESTlet, docs/verification/results/https-plain-http-url.md, C-054): https.get, post
// and request throw SSS_INVALID_URL for one, so the OWASP sample would not send its request. The
// other methods and the `.promise` forms are unverified.
// Only an `https` traced to N/https is checked: Node's own has the same name (#390, ADR 0005).
export const noPlainHttpUrl = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    if (calledObject(node) !== "https") return;
    if (!/^https\.[a-zA-Z]+(\.promise)?$/.test(calleeText(node))) return;
    const options = optionsObject(node);
    const url = options && propertyValue(options, "url");
    if (!url || !/^http:\/\//i.test(stringValue(url) ?? "")) return;
    if (tracedReceiver(node, model) !== "N/https") return;
    registerDiagnostic(url, "error", "N/https does not allow http:// URLs.");
  },
});
