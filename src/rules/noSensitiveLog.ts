import {
  type AnyJsAstNode,
  ast,
  defineRule,
  registerDiagnostic,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import {
  constInitializer,
  declarationOf,
  initializerOf,
  sameKindAndText,
  unwrap,
} from "../lib/bindings.ts";
import { ALL_ENTRY_POINTS } from "../lib/inference.ts";
import { logCall } from "../lib/log.ts";
import { moduleOfReceiver } from "../lib/module-calls.ts";
import { descendants, functionName, isFunction } from "../lib/script-side.ts";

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
 * `JSON.stringify`, and string conversion (a template or `+`), which turns a plain
 * object into "[object Object]".
 */
const STOPS = [
  "JS_STATIC_MEMBER_EXPRESSION",
  "JS_COMPUTED_MEMBER_EXPRESSION",
  "JS_TEMPLATE_ELEMENT",
  "JS_BINARY_EXPRESSION",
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
// const), the whole result of an `N/https` request call and its `.headers`, when a `log.*` call gets
// it as is, through `JSON.stringify` or in an object or array literal (a template or
// `+` prints a plain object as "[object Object]", so neither is reported). A
// member read (`headers['user-agent']`, `response.body`, `response.code`) is left
// alone: the skill's own GOOD samples log a header subset, `response.code` and, in
// references/02 and references/10, `response.body`, though references/05 and 10 mark
// logging `response.body` BAD (C-045). References/10's request-headers sample sits in a
// helper that receives `request`; the rule follows only an entry point's own
// parameter, so that sample is not reported. A rule that matches names (`password`, `token`)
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

/** Whether `node` reaches the log argument `top` whole, not through a member read or another call. */
function isLoggedWhole(node: AnyJsAstNode, top: AnyJsAstNode): boolean {
  if (sameKindAndText(node, top)) return true;
  for (const ancestor of node.ancestors()) {
    if (STOPS.includes(ancestor.kind)) return false;
    if (
      ancestor.kind === "JS_CALL_EXPRESSION" &&
      ancestor.callee?.text !== "JSON.stringify"
    )
      return false;
    if (sameKindAndText(ancestor, top)) return true;
  }
  return false;
}

/** `context.request.headers`, where `context` is an entry point's parameter. */
function isRequestHeaders(node: AnyJsAstNode, model: SemanticModel): boolean {
  if (node.kind !== "JS_STATIC_MEMBER_EXPRESSION") return false;
  const [object, property] = node.children();
  return property?.text === "headers" && isEntryRequest(object, model);
}

/** `context.request`, `{ request }` destructured from it, or a const copy of either. */
function isEntryRequest(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
): boolean {
  let current = unwrap(node);
  for (let step = 0; step < 5 && current; step++) {
    if (current.kind === "JS_STATIC_MEMBER_EXPRESSION") {
      const [context, property] = current.children();
      return (
        property?.text === "request" &&
        isEntryParameter(declarationOf(context, model))
      );
    }
    const binding = declarationOf(current, model);
    if (!binding) return false;
    const property = binding.parent;
    const destructured =
      (property?.kind === "JS_OBJECT_BINDING_PATTERN_SHORTHAND_PROPERTY" &&
        binding.text === "request") ||
      (property?.kind === "JS_OBJECT_BINDING_PATTERN_PROPERTY" &&
        property.children()[0]?.text === "request");
    if (destructured) {
      const owner = binding
        .ancestors()
        .find(
          (a) =>
            a.kind === "JS_FORMAL_PARAMETER" ||
            a.kind === "JS_VARIABLE_DECLARATOR",
        );
      if (owner?.kind === "JS_FORMAL_PARAMETER")
        return isEntryParameter(binding);
      const source = owner
        ?.children()
        .find((c) => c.kind === "JS_INITIALIZER_CLAUSE")
        ?.children()[0];
      return isEntryParameter(declarationOf(source, model));
    }
    current = constInitializer(binding);
  }
  return false;
}

/** Whether a binding is (or is destructured from) the first parameter of an entry point function. */
function isEntryParameter(binding: AnyJsAstNode | undefined): boolean {
  if (!binding) return false;
  const fn = binding.ancestors().find(isFunction);
  if (!fn) return false;
  const name = functionName(fn);
  if (!name || !ALL_ENTRY_POINTS.has(name)) return false;
  const parameter = binding
    .ancestors()
    .find((a) => a.kind === "JS_FORMAL_PARAMETER" || sameKindAndText(a, fn));
  return parameter && sameKindAndText(parameter, fn)
    ? sameKindAndText(binding.parent, fn) // `context => ...`
    : sameKindAndText(parameter?.parent?.children()[0], parameter);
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
