import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";

/** An account-specific URL pattern and what to use instead, most specific first. */
const PATTERNS: { pattern: RegExp; message: string }[] = [
  {
    message:
      "Hard-coded NetSuite account domain; it differs between accounts and sandboxes, so build the URL with N/url (resolveScript, resolveRecord or resolveDomain).",
    pattern:
      /\b[a-z0-9][\w-]*\.(?:app|extforms|restlets\.api|suitetalk\.api)\.netsuite\.com\b/i,
  },
  {
    message:
      "Hard-coded script URL; build it with url.resolveScript() from N/url.",
    pattern: /\/app\/site\/hosting\/(?:scriptlet|restlet)\.nl\b/i,
  },
  {
    message:
      "Hard-coded File Cabinet media URL; it carries the account and the file's id, so read the file's url from N/file instead.",
    pattern: /\/core\/media\/media\.nl\b/i,
  },
  {
    message:
      "Hard-coded record URL; build it with url.resolveRecord() from N/url.",
    pattern: /\/app\/[\w/]+\.nl\?[^\s'"`]*\bid=/i,
  },
];

// Tier 1, Oracle's SAFE guide (`netsuite-sdf-safe-guide/SKILL.md`), pitfall 102:
// "Hardcoding Suitelet Domain or URL: Hardcoding a NetSuite domain (for example,
// `https://1234567.app.netsuite.com/...`) breaks when the script is deployed to a
// different account, sandbox, or environment. Use `url.resolveScript()` from the
// `N/url` module to build Suitelet URLs dynamically". Oracle's OWASP skill,
// `references/05-security-misconfiguration.md`, section 9: "URLs, account IDs, and
// environment-specific values hardcoded in scripts can break deployments when moving
// between sandbox and production". The upgrade skill's `references/breaking-changes.md`
// maps `nlapiResolveURL` to `url.resolveRecord`, `resolveScript` and `resolveTaskLink`.
//
// The script works in the account it was written for, so `warn`; Oracle lists it as a
// pitfall, so `recommended` (docs/rule-priority.md). It reports a string or
// template chunk holding an account domain (`<account>.app.netsuite.com` and the
// extforms, RESTlet and SuiteTalk hosts), a `scriptlet.nl` or `restlet.nl` path, a
// `media.nl` File Cabinet URL, or an `/app/...nl?...id=` record URL; one report per
// string. Relative script paths are reported too, as #59 asks: the skills' own samples
// hard-code them (C-038, a code sample against pitfall 102's advice, not a
// recommendation conflict).
export const noHardcodedAccountUrls = defineRule({
  query: ast("JS_STRING_LITERAL_EXPRESSION", "JS_TEMPLATE_CHUNK_ELEMENT"),
  run(node) {
    const found = PATTERNS.find(({ pattern }) => pattern.test(node.text));
    if (found) registerDiagnostic(node, "warning", found.message);
  },
});
