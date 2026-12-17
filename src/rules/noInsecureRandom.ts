import {
  type AnyJsAstNode,
  ast,
  defineRule,
  type JsCallExpression,
  registerDiagnostic,
} from "@biomejs/runtime/plugin";
import { propertyKeyName } from "../lib/options.ts";
import { functionName, isFunction } from "../lib/script-side.ts";

// Names that say the value is a token, an id or a secret.
const SECRET_WORD =
  /token|nonce|secret|passw(or)?d|salt|uuid|guid|session|csrf|otp|key/i;
const ID = /(^|_)id$|[a-z]Id$|ID$/;

const isString = (node: AnyJsAstNode | undefined) =>
  node?.kind === "JS_STRING_LITERAL_EXPRESSION" ||
  node?.kind === "JS_TEMPLATE_EXPRESSION";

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
      ancestor.kind === "JS_TEMPLATE_ELEMENT" ||
      (ancestor.kind === "JS_BINARY_EXPRESSION" &&
        ancestor.operatorToken === "+" &&
        (isString(ancestor.left) || isString(ancestor.right))) ||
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

// Names that say a timestamp is a token or a secret, and names that say it is a time.
const CLOCK_TOKEN =
  /token|nonce|secret|passw(or)?d|salt|csrf|otp|session_?id|uuid|guid/i;
const TIME_WORD = /time|date|stamp|expir|issued|ttl|age|start|end|At$/i;
// A name that makes something (`generateTokenTimestamp`) names what it makes.
const MAKER = /^(generate|create|make|new|build)[A-Z_]/;

/** `Date.now()`, or `getTime()`/`valueOf()` on a `new Date()` made with no arguments. */
function isClock(call: JsCallExpression): boolean {
  const callee = call.callee?.text.replace(/\s/g, "");
  if (call.arguments?.args.length) return false;
  return (
    callee === "Date.now" ||
    callee === "newDate().getTime" ||
    callee === "newDate().valueOf" ||
    callee === "(newDate()).getTime"
  );
}

/**
 * Whether a clock reading becomes a token: it passes only through string-making
 * (a `+` with a string, a template, a method call on it such as `toString(36)`) up
 * to a variable, property or function whose name says token, nonce or secret, and
 * not a time (`tokenExpiry`, `startTime`) unless it makes one (`generateTokenTimestamp`). Arithmetic, a call that takes it as an
 * argument, or any other use stops the walk, so expiries, timings, cache keys and
 * error references are left alone.
 */
function isClockToken(call: AnyJsAstNode): boolean {
  for (const ancestor of call.ancestors()) {
    const name = storedName(ancestor);
    if (name !== undefined || isFunction(ancestor))
      return (
        !!name &&
        CLOCK_TOKEN.test(name) &&
        (MAKER.test(name) || !TIME_WORD.test(name))
      );
    if (CLOCK_PASSTHROUGH.has(ancestor.kind)) continue;
    if (
      ancestor.kind === "JS_BINARY_EXPRESSION" &&
      ancestor.operatorToken === "+" &&
      (isString(ancestor.left) || isString(ancestor.right))
    )
      continue;
    if (
      ancestor.kind === "JS_STATIC_MEMBER_EXPRESSION" &&
      ancestor.parent?.kind === "JS_CALL_EXPRESSION"
    )
      continue;
    if (
      ancestor.kind === "JS_CALL_EXPRESSION" &&
      ancestor.callee?.kind === "JS_STATIC_MEMBER_EXPRESSION"
    )
      continue;
    return false;
  }
  return false;
}

const CLOCK_PASSTHROUGH = new Set([
  "JS_PARENTHESIZED_EXPRESSION",
  "JS_TEMPLATE_ELEMENT",
  "JS_TEMPLATE_ELEMENT_LIST",
  "JS_TEMPLATE_EXPRESSION",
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
// reported only when it reaches a token, nonce, secret, CSRF, OTP or session id name
// through string-making alone; arithmetic (an expiry), a time name (`tokenIssuedAt`)
// or any other use stops it. The SAFE guide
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
    if (node.callee?.text !== "Math.random" || !looksLikeToken(node)) return;
    registerDiagnostic(
      node,
      "error",
      "Math.random() is predictable; generate tokens, ids and secrets with N/crypto/random (generateUUID, generateBytes or generateInt).",
    );
  },
});
