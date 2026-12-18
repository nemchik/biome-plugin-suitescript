import { owasp, type RuleData } from "../sources.ts";

export default {
  cases: [["noUnsafeCsp.js", 5]],
  description:
    "No Content-Security-Policy that lets any script run (`'unsafe-inline'`, `'unsafe-eval'`, `*` or a bare scheme in `script-src`, or in `default-src` without one; with `'strict-dynamic'` and a nonce or hash, only `'unsafe-eval'`)",
  preset: {
    optIn:
      "the skill's own SuiteCommerce Advanced template needs `'unsafe-eval'`",
  },
  sources: [
    owasp(),
    owasp(
      "OWASP skill: CSP templates",
      "references/appendices/appendix-csp-header-templates.md",
    ),
    owasp(
      "OWASP skill: client-side security",
      "references/09-client-side-security.md",
    ),
    owasp("OWASP skill: XSS", "references/03-xss-output-encoding.md"),
  ],
} satisfies RuleData;
