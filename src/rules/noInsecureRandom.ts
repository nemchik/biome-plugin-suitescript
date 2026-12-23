import {
  type AnyJsAstNode,
  ast,
  defineRule,
  type JsCallExpression,
  registerDiagnostic,
} from "@biomejs/runtime/plugin";
import { calleeText, functionName, isFunction } from "../lib/ast.ts";
import { propertyKeyName } from "../lib/options.ts";
import {
  carriesValue,
  isStringConcatenation,
  isUntaggedTemplate,
  templateHoles,
} from "../lib/strings.ts";

// Names that say the value is a token, an id or a secret.
const SECRET_WORD =
  /token|nonce|secret|passw(or)?d|salt|uuid|guid|session|csrf|otp|key/i;
const ID = /(^|_)id$|[a-z]Id$|ID$/;

/** The name a value is stored under: a variable, a property or an assignment target. */
function storedName(node: AnyJsAstNode): string | undefined {
  if (node.kind === "JS_VARIABLE_DECLARATOR") return node.id?.text;
  if (node.kind === "JS_PROPERTY_OBJECT_MEMBER") return propertyKeyName(node);
  if (node.kind === "JS_ASSIGNMENT_EXPRESSION")
    return node.children()[0]?.text.split(".").pop();
  if (isFunction(node)) return functionName(node);
  return undefined;
}

/**
 * Whether `Math.random()` here makes a token, an id or a secret: its value is
 * turned into a string, or it is stored under (or returned from a function with) a
 * name that says so. Stops at the first name or function.
 */
function looksLikeToken(call: AnyJsAstNode): boolean {
  for (const ancestor of call.ancestors()) {
    if (
      (ancestor.kind === "JS_TEMPLATE_ELEMENT" && carriesValue(ancestor)) ||
      isStringConcatenation(ancestor) ||
      (ancestor.kind === "JS_STATIC_MEMBER_EXPRESSION" &&
        ancestor.children()[1]?.text === "toString")
    ) {
      return true;
    }
    const name = storedName(ancestor);
    if (name !== undefined || isFunction(ancestor))
      return !!name && (SECRET_WORD.test(name) || ID.test(name));
  }
  return false;
}

// Words that say a timestamp is a token or a secret, and words that say it is a time.
const CLOCK_TOKEN = new Set([
  "token",
  "nonce",
  "secret",
  "password",
  "passwd",
  "salt",
  "csrf",
  "otp",
  "uuid",
  "guid",
  "sessionid",
]);
const TIME_WORD =
  /^(time|timestamp|date|stamp|expir\w*|issued|ttl|age|start|end|at|on|refresh|sent)$/;
// A name that makes something (`generateTokenTimestamp`) names what it makes.
const MAKER = new Set(["generate", "create", "make", "new", "build"]);

/** The lower-case words of a camelCase, PascalCase or snake_case name. */
function words(name: string): string[] {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(Boolean);
}

/**
 * Whether a name says a clock reading stored under it is a token: a token word
 * (`pageToken`, `session_id`) and no time word (`tokenExpiry`, `otpSentOn`). A name
 * that makes one (`generateTokenTimestamp`) counts despite a time word, but only for
 * a reading made into a string: a bare one under it is a time.
 */
function isClockTokenName(name: string, madeString: boolean): boolean {
  const w = words(name);
  const token =
    w.some((word) => CLOCK_TOKEN.has(word)) ||
    w.some((word, i) => word === "session" && w[i + 1] === "id");
  return (
    token &&
    ((madeString && MAKER.has(w[0] ?? "")) ||
      !w.some((word) => TIME_WORD.test(word)))
  );
}

/** `Date.now()`, or `getTime()`/`valueOf()` on a `new Date()` made with no arguments. */
function isClock(call: JsCallExpression): boolean {
  const callee = calleeText(call).replace(/\s/g, "");
  if (call.arguments?.args.length) return false;
  return (
    callee === "Date.now" ||
    callee === "newDate().getTime" ||
    callee === "newDate().valueOf" ||
    callee === "(newDate()).getTime"
  );
}

/**
 * Whether a clock reading becomes a token: it passes, bare or only through
 * string-making (a `+` with a string literal, an untagged template whose only `${}` it
 * is, a method call on it such as `toString(36)`), up to a variable, property or
 * function whose name says token, nonce or secret and has no time word (see
 * {@link isClockTokenName}): `nonce = new Date().getTime()` is reported,
 * `otpSentOn = Date.now()` is a time. Arithmetic, a call that takes it as an argument,
 * a second value beside it (`${Date.now()}.${signature}`) or any other use stops the
 * walk, so expiries, timings, cache keys, error references and signed tokens are left
 * alone.
 */
function isClockToken(call: AnyJsAstNode): boolean {
  let madeString = false;
  for (const ancestor of call.ancestors()) {
    const name = storedName(ancestor);
    if (name !== undefined || isFunction(ancestor))
      return !!name && isClockTokenName(name, madeString);
    if (ancestor.kind === "JS_TEMPLATE_EXPRESSION") {
      if (!isUntaggedTemplate(ancestor) || templateHoles(ancestor).length !== 1)
        return false;
      madeString = true;
      continue;
    }
    if (carriesValue(ancestor) || CLOCK_PASSTHROUGH.has(ancestor.kind))
      continue;
    if (isStringConcatenation(ancestor)) {
      madeString = true;
      continue;
    }
    if (
      ancestor.kind === "JS_STATIC_MEMBER_EXPRESSION" &&
      ancestor.parent?.kind === "JS_CALL_EXPRESSION"
    )
      continue;
    if (
      ancestor.kind === "JS_CALL_EXPRESSION" &&
      ancestor.callee?.kind === "JS_STATIC_MEMBER_EXPRESSION"
    ) {
      madeString = true;
      continue;
    }
    return false;
  }
  return false;
}

// Statements a clock reading passes through on its way to a name.
const CLOCK_PASSTHROUGH = new Set([
  "JS_INITIALIZER_CLAUSE",
  "JS_RETURN_STATEMENT",
  "JS_STATEMENT_LIST",
  "JS_FUNCTION_BODY",
]);

// Tier 1: Oracle's OWASP skill, OSCP-025 (SKILL.md, High, so `error`: ADR 0013):
// "`Math.random()` uses a PRNG that is not cryptographically secure. Tokens
// generated with it can be predicted by an attacker who observes a few outputs";
// its fix is `N/crypto/random` (`random.generateUUID()`). Its
// references/06-cryptography-data-protection.md: "Never use `Math.random()` for
// security-sensitive values such as tokens, nonces, or session identifiers". The same
// section marks "BAD: Timestamp-based tokens", `return 'token_' +
// Date.now().toString(36); // Completely predictable`, so a `Date.now()` or
// `new Date().getTime()` made into a token is reported too, but only by name: the
// skill's GOOD samples build error references the same way (`'ERR-' +
// Date.now().toString(36)`, references/05) and time requests with it (references/10),
// and references/09's GOOD CSRF token joins a timestamp to an HMAC. A timestamp is
// reported only when it is made into a string and reaches a token, nonce, secret,
// CSRF, OTP or session id name (matched by word: `pageToken`, not `rootPath`) through
// string-making alone; arithmetic (an expiry), a time word in the name (`tokenIssuedAt`,
// `lastTokenRefresh`), a second value joined to it (the GOOD CSRF token, `+` or
// template alike) or any other use stops it. A bare reading (`const nonce = new
// Date().getTime()`) is reported under such a name too, by the maintainer's decision
// of 2026-12-17 on #192: the name says it is used as a token, and a time word
// (`otpSentOn`, `lastTokenRefresh`) still marks it a time. The SAFE guide
// (references/05-security-privacy.md) agrees: "Don't use `Math.random()` for
// cryptographic purposes. Use `N/crypto/random`". The skill's quick-reference rates
// the same pitfall (P29) Medium; SKILL.md outranks it (C-035, not testable). The type
// definitions (N/crypto/random.d.ts) say the module "is available for both client and
// server scripts". Tier 0: docs/adr/0005-guessing-rules-are-in-no-preset.md. It
// guesses intent, so no preset includes it: only a `Math.random()` turned into a
// string, or stored under or returned from a name like a token, id or secret, is
// reported, so sampling (`Math.random() < 0.01`, as in the SAFE guide's timing
// appendix) and random picks are left alone. A recommendation, not a platform
// claim, so nothing to verify.
export const noInsecureRandom = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    if (isClock(node) && isClockToken(node)) {
      registerDiagnostic(
        node,
        "error",
        "A timestamp is predictable; generate tokens, nonces and secrets with N/crypto/random (generateUUID, generateBytes or generateInt).",
      );
      return;
    }
    if (calleeText(node) !== "Math.random" || !looksLikeToken(node)) return;
    registerDiagnostic(
      node,
      "error",
      "Math.random() is predictable; generate tokens, ids and secrets with N/crypto/random (generateUUID, generateBytes or generateInt).",
    );
  },
});
