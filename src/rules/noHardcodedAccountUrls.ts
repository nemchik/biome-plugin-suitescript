import {
  type AnyJsAstNode,
  ast,
  registerDiagnostic,
} from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";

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

/**
 * An `h=` or `ns-at=` with a long value of letters and digits: not a height, a color or a
 * word.
 */
const ACCESS_VALUE =
  /[?&](?:amp;)?(h|ns-at)=(?=[\w-]*\d)(?=[\w-]*[a-z])[\w-]{16}/i;

const ACCESS_MESSAGES: Record<string, string> = {
  h: "Hard-coded NetSuite URL that carries an access hash (h=); read the URL at run time instead: a file's url from N/file, or url.resolveScript() with returnExternalUrl for a Suitelet.",
  "ns-at":
    "Hard-coded NetSuite URL that carries an anti-tampering value (ns-at=); read the URL at run time instead, with url.resolveScript() and returnExternalUrl.",
};

/** The pages whose URLs carry one. */
const ACCESS_PAGE = /\b(?:media|scriptlet)\.nl\b/i;

/** An account id: `compid=`, or `c=` with a value like one or with its value in the next part. */
const ACCOUNT = /[?&](?:amp;)?(?:compid=|c=(?:[a-z]*\d{3}|$))/i;

const OTHER_SITE = /\bhttps?:\/\/(?![\w.-]*\bnetsuite\.com\b)\w/i;

/** What joins the parts of one string. */
const JOINS = new Set([
  "JS_BINARY_EXPRESSION",
  "JS_PARENTHESIZED_EXPRESSION",
  "JS_TEMPLATE_ELEMENT",
  "JS_TEMPLATE_ELEMENT_LIST",
  "JS_TEMPLATE_EXPRESSION",
]);

/** The fixed parts of the string an expression builds with `+` or a template. */
function* fixedParts(node: AnyJsAstNode): Generator<string> {
  const left = [node];
  for (let next = left.pop(); next; next = left.pop()) {
    if (next.kind === "JS_STRING_LITERAL_EXPRESSION")
      yield next.text.slice(1, -1);
    else if (next.kind === "JS_TEMPLATE_CHUNK_ELEMENT") yield next.text;
    else if (JOINS.has(next.kind))
      for (const child of next.children().toReversed()) left.push(child);
  }
}

/** The message for a string with the access value of a NetSuite URL, whole or built from parts around it. */
function accessMessage(node: AnyJsAstNode): string | undefined {
  const name = ACCESS_VALUE.exec(node.text)?.[1];
  if (!name) return undefined;
  let whole = node;
  while (whole.parent && JOINS.has(whole.parent.kind)) whole = whole.parent;
  const parts = [...fixedParts(whole)];
  const ofNetSuite =
    parts.some((part) => ACCESS_PAGE.test(part) && !OTHER_SITE.test(part)) ||
    (parts.some((part) => ACCOUNT.test(part)) &&
      !parts.some((part) => OTHER_SITE.test(part)));
  return ofNetSuite ? ACCESS_MESSAGES[name.toLowerCase()] : undefined;
}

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
//
// A URL that also carries an access hash (`h=`) says so instead, and the string with the
// hash is reported when the URL is built from parts (#317). What Oracle says of it (Tier 3): the
// image URL to copy from a file with "Available Without Login" checked has the format
// `/core/media/media.nl?id=20&c=ACCT83022&h=9087...` ("Including Images in Online Forms",
// article_162316202006), and `isOnline` lets "users download the file outside of a
// current NetSuite login session" ("File.isOnline", section_4229270451). No Oracle page
// found says what `h` does. That it is what lets a request in, and that it stops working
// when it changes, is unverified, so the message claims neither. `file.url` is "The URL of a
// file" (section_4229268651), and `url.resolveScript` returns a Suitelet's external URL
// with `returnExternalUrl` (section_4358672433). That page shows `ns-at=` in the external
// URL, not `h=`: `...scriptlet.nl?script=123&deploy=123&ns-at=[...anti-tampering...]`. It is
// reported like `h=`, under Oracle's name for it; what it does is unverified too. An
// external Suitelet URL with `h=` is taken to be an older one (unverified).
//
// `url.resolveRecord` builds a script's page (type `script` or the script's own type) and a
// deployment's (`scriptdeployment`), but refuses `role`, `savedsearch` and `file`
// (docs/verification/results/url-resolve-internal-pages.md), so the rule's page says so.
export const noHardcodedAccountUrls = defineRule({
  query: ast("JS_STRING_LITERAL_EXPRESSION", "JS_TEMPLATE_CHUNK_ELEMENT"),
  run(node) {
    const message =
      accessMessage(node) ??
      PATTERNS.find(({ pattern }) => pattern.test(node.text))?.message;
    if (message) registerDiagnostic(node, "warning", message);
  },
});
