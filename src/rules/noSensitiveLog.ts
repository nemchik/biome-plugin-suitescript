import {
  type AnyJsAstNode,
  ast,
  registerDiagnostic,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import { calleeText, descendants } from "../lib/ast.ts";
import {
  declarationOf,
  initializerOf,
  isTestedBy,
  sameKindAndText,
  unwrap,
} from "../lib/bindings.ts";
import { isEntryPoint } from "../lib/entry-point-lookup.ts";
import { defineRule, perFile } from "../lib/file.ts";
import { ALL_ENTRY_POINTS } from "../lib/inference.ts";
import { logCall } from "../lib/log.ts";
import { moduleOfReceiver } from "../lib/module-calls.ts";
import { readsFromParameter } from "../lib/parameter-read.ts";

/** N/https calls that return a ClientResponse. */
const REQUESTS = [
  "delete",
  "get",
  "post",
  "put",
  "request",
  "requestRestlet",
  "requestSuiteTalkRest",
  "requestSuitelet",
];

/**
 * Where a value stops being logged whole: a member read, a call other than
 * `JSON.stringify`, string conversion (a template or `+`), which turns a plain
 * object into "[object Object]", and a comparison, `in` or `instanceof`, which give a
 * boolean. An operator that only tests the value (`isTestedBy`) stops it too.
 */
const STOPS = [
  "JS_STATIC_MEMBER_EXPRESSION",
  "JS_COMPUTED_MEMBER_EXPRESSION",
  "JS_TEMPLATE_ELEMENT",
  "JS_BINARY_EXPRESSION",
  "JS_IN_EXPRESSION",
  "JS_INSTANCEOF_EXPRESSION",
];

// Oracle's OWASP skill (SKILL.md, OSCP-043 "Logging Sensitive Data (PII,
// Credentials)", Critical): "Passwords, API keys, tokens, SSNs, credit card numbers,
// and other sensitive data written to logs are exposed to anyone with execution log
// access". Its references/10-logging-monitoring.md ("What Not to Log") marks BAD
// "Logging request headers (may contain Authorization tokens)",
// `log.debug('Request headers', JSON.stringify(request.headers))`, and
// `log.debug('API response', JSON.stringify(response))` for an `https.post` response
// ("Response may contain tokens or sensitive data"); references/05 ("Logging
// credentials and full request/response bodies") logs `JSON.stringify(response.headers)`
// in its BAD sample and "Log response status, not full body" in its GOOD one. Critical is `error` under ADR 0013 (docs/rule-priority.md, "Severity
// and presets"), so it is in `recommended`. The rule does not guess from names: it
// reports `<entry point parameter>.request.headers` (also destructured or copied to a
// variable that is never assigned again), the whole result of an `N/https` request call and its `.headers`, when a `log.*` call gets
// it as is, through `JSON.stringify` or in an object or array literal (a template or
// `+` prints a plain object as "[object Object]", so neither is reported). One that is only
// tested (`headers ? "yes" : "no"`, `!!headers`) is not logged, so it is left alone too. A
// member read (`headers['user-agent']`, `response.body`, `response.code`) is left
// alone: the skill's own GOOD samples log a header subset, `response.code` and, in
// references/02 and references/10, `response.body`, though references/05 and 10 mark
// logging `response.body` BAD (C-045). References/10's request-headers sample sits in a
// helper that receives `request`; the rule follows only an entry point's own
// parameter (`isEntryPoint` says what is one), so that sample is not reported. A rule that matches names (`password`, `token`)
// would guess, so it is not part of this one (#192: any name-matching part is
// opt-in). This is a recommendation; there is no platform claim to verify.
export const noSensitiveLog = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const log = logCall(node, model);
    if (!log) return;
    for (const argument of log.args) {
      for (const candidate of [argument, ...descendants(argument)]) {
        const problem = isRequestHeaders(candidate, model)
          ? HEADERS
          : isHttpsResponse(candidate, model)
            ? RESPONSE
            : isResponseHeaders(candidate, model)
              ? RESPONSE_HEADERS
              : undefined;
        if (problem && isLoggedWhole(candidate, argument)) {
          registerDiagnostic(candidate, "error", problem);
        }
      }
    }
  },
});

const HEADERS =
  "Do not log the request headers: they carry Authorization and Cookie values. Log only the headers you need.";
const RESPONSE =
  "Do not log a whole https response: its headers and body can carry tokens. Log its status code instead.";

const RESPONSE_HEADERS =
  "Do not log a whole https response's headers: they can carry tokens and cookies. Log only the headers you need.";

/** `<https response>.headers`, the response inline or through a variable. */
function isResponseHeaders(node: AnyJsAstNode, model: SemanticModel): boolean {
  if (node.kind !== "JS_STATIC_MEMBER_EXPRESSION") return false;
  const [object, property] = node.children();
  return (
    property?.text === "headers" &&
    !!object &&
    isHttpsResponse(unwrap(object) ?? object, model)
  );
}

/** Whether `node` reaches the log argument `top` whole, not through a member read, another call or a test of it. */
function isLoggedWhole(node: AnyJsAstNode, top: AnyJsAstNode): boolean {
  if (sameKindAndText(node, top)) return true;
  let value = node;
  for (const ancestor of node.ancestors()) {
    if (STOPS.includes(ancestor.kind) || isTestedBy(value, ancestor))
      return false;
    if (
      ancestor.kind === "JS_CALL_EXPRESSION" &&
      calleeText(ancestor) !== "JSON.stringify"
    )
      return false;
    if (sameKindAndText(ancestor, top)) return true;
    value = ancestor;
  }
  return false;
}

/** Whether `node` is a whole value: a member read or a variable, not the name inside one. */
const isValue = (node: AnyJsAstNode): boolean =>
  node.kind === "JS_STATIC_MEMBER_EXPRESSION" ||
  node.kind === "JS_COMPUTED_MEMBER_EXPRESSION" ||
  node.kind === "JS_IDENTIFIER_EXPRESSION" ||
  // `{ headers }`
  node.parent?.kind === "JS_SHORTHAND_PROPERTY_OBJECT_MEMBER";

/** Whether the file around a node has the word `headers`: without it nothing reads any. */
const namesHeaders = perFile((root) => root.text.includes("headers"));

/** Whether `node` is `context.request.headers`, where `context` is an entry point's parameter. */
function isRequestHeaders(node: AnyJsAstNode, model: SemanticModel): boolean {
  const fn =
    namesHeaders(node) &&
    isValue(node) &&
    readsFromParameter(node, model, "request", "headers");
  return !!fn && isEntryPoint(fn, model, (name) => ALL_ENTRY_POINTS.has(name));
}

/** An `N/https` request call, or a variable it initialises. */
function isHttpsResponse(node: AnyJsAstNode, model: SemanticModel): boolean {
  const value =
    node.kind === "JS_IDENTIFIER_EXPRESSION"
      ? initializerOf(declarationOf(node, model))
      : node;
  if (value?.kind !== "JS_CALL_EXPRESSION") return false;
  const callee = value.callee;
  if (callee?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return false;
  const [receiver, method] = callee.children();
  return (
    !!receiver &&
    REQUESTS.includes(method?.text ?? "") &&
    moduleOfReceiver(receiver, model) === "N/https"
  );
}
