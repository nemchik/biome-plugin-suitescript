/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
  const onRequest = (context) => {
    // Reported: 'unsafe-inline' in script-src.
    context.response.setHeader({
      name: "Content-Security-Policy",
      value: "default-src 'self'; script-src 'self' 'unsafe-inline'",
    });
    // Reported: 'unsafe-eval' in script-src, built from an array.
    context.response.setHeader({
      name: "content-security-policy",
      value: [
        "default-src 'none'",
        "script-src 'self' https://*.netsuite.com 'unsafe-eval'",
      ].join("; "),
    });
    // Reported: a wildcard source in script-src, through a variable.
    const csp = "script-src *; object-src 'none'";
    context.response.setHeader({ name: "Content-Security-Policy", value: csp });
    // Reported: a bare scheme in default-src when there is no script-src.
    context.response.addHeader({
      name: "Content-Security-Policy",
      value: "default-src https:",
    });

    // Not reported: the OWASP skill's strict policy ('unsafe-inline' only in style-src).
    context.response.setHeader({
      name: "Content-Security-Policy",
      value: [
        "default-src 'self'",
        "script-src 'self' https://*.netsuite.com",
        "style-src 'self' 'unsafe-inline' https://*.netsuite.com",
        "img-src 'self' data: https://*.netsuite.com",
        "frame-ancestors 'self'",
      ].join("; "),
    });
    // Not reported: what an expression returns is unknown, even one whose code holds
    // braces and an unsafe-looking string.
    context.response.setHeader({
      name: "Content-Security-Policy",
      value: `script-src 'self' ${pick({ strict: true }, " 'unsafe-inline' ")}`,
    });
    // Not reported: a nonce in a template literal.
    const nonce = "abc";
    context.response.setHeader({
      name: "Content-Security-Policy",
      value: `default-src 'none'; script-src 'self' 'nonce-${nonce}'`,
    });
    // Not reported: with 'strict-dynamic' and a nonce, CSP3 browsers ignore host and
    // scheme sources (the OWASP skill's SPA sample, references/09).
    context.response.setHeader({
      name: "Content-Security-Policy",
      value: [
        "default-src 'none'",
        `script-src 'nonce-${nonce}' 'strict-dynamic' https:`,
      ].join("; "),
    });
    // Reported: 'strict-dynamic' does not neutralise 'unsafe-eval'.
    context.response.setHeader({
      name: "Content-Security-Policy",
      value: `script-src 'nonce-${nonce}' 'strict-dynamic' 'unsafe-eval'`,
    });
    // Not reported: Report-Only does not enforce anything.
    context.response.setHeader({
      name: "Content-Security-Policy-Report-Only",
      value: "script-src 'unsafe-inline'",
    });
    // Not reported: another header.
    context.response.setHeader({ name: "X-Frame-Options", value: "SAMEORIGIN" });
  };
  return { onRequest };
});
