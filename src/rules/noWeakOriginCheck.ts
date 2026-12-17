import {
  type AnyJsAstNode,
  ast,
  defineRule,
  type JsCallExpression,
  registerDiagnostic,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import {
  constInitializer,
  declarationOf,
  resolveConst,
  sameKindAndText,
  unwrap,
} from "../lib/bindings.ts";
import { callArguments, stringValue } from "../lib/options.ts";
import { firstParameter, firstParameterOwner } from "../lib/parameters.ts";
import { descendants, functionName, isFunction } from "../lib/script-side.ts";

// Oracle's OWASP skill (SKILL.md, OSCP-038 "Wildcard postMessage Origins", High):
// "Sending or receiving `postMessage` without checking the origin allows any website
// to send malicious messages to the script". Its references/09-client-side-security.md
// ("postMessage Security") marks two checks BAD: "Weak origin check with indexOf
// (bypassable)", `event.origin.indexOf('company.com') !== -1`, "Bypassed by:
// "evil-company.com" or "company.com.evil.com"", and "Unanchored regex for origin
// check", `/company\.com/.test(event.origin)`; its GOOD check is an "Anchored regex:
// matches exactly the allowed origins" or an exact match. quick-reference.md lists
// "P06 | Unanchored regex for origin validation | High | Anchor with `^https://` and
// `$` end boundary." High is `error` under ADR 0013 (docs/rule-priority.md, "Severity
// and presets"), so it is in `recommended`.
//
// No check at all is the weakest check, so this rule reports it too: quick-reference.md
// lists "P05 | No origin check on postMessage listeners | High | Validate `e.origin`
// with anchored regex or exact match.", and its 4d "postMessage Origin Validation",
// references/09 ("BAD: No origin check - accepts messages from any source") and
// OSCP-038 ("BAD: No origin check on message listener") show a listener that reads
// `e.data` and never `e.origin`. High, so `error` in `recommended` like the rest of
// the rule: a new rule would have the same scope, source and level.
//
// A loose regex is P06's other half: "Anchor with `^https://` and `$` end boundary",
// and the quick reference's GOOD "anchored regex with protocol" is
// `/^https:\/\/[a-z0-9\-]+\.netsuite\.com$/`, every dot escaped and the subdomain a
// character class. An anchored pattern that is not tied to `https:`, or that has an
// unescaped `.` (`^https://.*`, `^https://app.company.com$`, which accepts
// `https://app-company.com`), lets another host through the same way.
//
// The rule does not guess: it reads only the `origin` of a `message` handler's event
// (an `addEventListener('message', ...)` callback or an `onmessage` handler), so
// `location.origin` and other origins are left alone. A missing check is reported only
// on a window's messages, the ones another site can send: a bare `addEventListener` or
// `onmessage`, or one on `window`, `self`, `globalThis`, `top`, `parent`, `frames`,
// `opener` or a frame's `contentWindow`. A `Worker`, `SharedWorker` port, `MessageChannel`
// port or `BroadcastChannel` only gets messages from the page's own code, and a receiver
// the rule cannot identify is left alone too. It reports `includes` and
// `indexOf` on that origin; a regex literal (directly or through a `const`) that does
// not anchor every alternative with `^` and `$`, or is loose as above; and a handler
// (inline, a function declaration or a `const` bound to one) whose event is only
// ever read for other properties (`event.data`, `({ data })`). Reading `origin`,
// comparing `source` with ===, or any other use of the event (passed to a function,
// copied, destructured into a variable or with a rest element) counts as a check,
// since it may happen there; a handler that reads no event is left alone. So, as known
// gaps, a destructured `source` counts even if it is never compared, any read of
// `origin` counts (logging it, too), and a pattern built with `new RegExp(...)` is not
// read. A regex's `i` flag is honoured. This is a recommendation; there is no platform
// claim to verify.
export const noWeakOriginCheck = defineRule({
  query: ast("JS_CALL_EXPRESSION", "JS_ASSIGNMENT_EXPRESSION", {
    semantic: true,
  }),
  run(node, { model }) {
    reportUncheckedListener(node, model);
    if (node.kind === "JS_CALL_EXPRESSION") reportWeakCheck(node, model);
  },
});

/** Reports a window `message` listener that reads its event but never its origin. */
function reportUncheckedListener(
  node: AnyJsAstNode,
  model: SemanticModel,
): void {
  const handler = handlerOf(node);
  if (handler && listensOnWindow(node) && readsDataButNotOrigin(handler, model))
    registerDiagnostic(handler, "error", UNCHECKED);
}

/** Reports a substring or weak regex check of a message's origin. */
function reportWeakCheck(node: JsCallExpression, model: SemanticModel): void {
  const callee = node.callee;
  if (callee?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return;
  const [object, member] = callee.children();
  if (!object || !member) return;
  const first = callArguments(node)[0];

  if (member.text === "includes" || member.text === "indexOf") {
    if (isMessageOrigin(object, model))
      registerDiagnostic(node, "error", SUBSTRING);
  } else if (member.text === "match" || member.text === "search") {
    const weak = isMessageOrigin(object, model) && regexWeakness(first, model);
    if (weak) registerDiagnostic(node, "error", weak);
  } else if (member.text === "test") {
    const weak = isMessageOrigin(first, model) && regexWeakness(object, model);
    if (weak) registerDiagnostic(node, "error", weak);
  }
}

// A window, reached through any of the window's own names for itself or its relatives.
const WINDOW =
  /^(?:window|self|globalThis|top|parent|frames|opener)(?:\.(?:window|self|top|parent|frames|opener))*$/;

/**
 * Whether a listener (`x.addEventListener(...)` or `x.onmessage = ...`) is on a
 * window: none named (the global one), a window name, or a frame's `contentWindow`.
 */
function listensOnWindow(node: AnyJsAstNode): boolean {
  const target =
    node.kind === "JS_CALL_EXPRESSION"
      ? node.callee?.text
      : node.children()[0]?.text;
  const path = (target ?? "").replace(/\s/g, "").replace(/\?\./g, ".");
  const dot = path.lastIndexOf(".");
  if (dot < 0) return true;
  const receiver = path.slice(0, dot);
  return WINDOW.test(receiver) || /(^|\.)contentWindow$/.test(receiver);
}

const UNCHECKED =
  "This message listener reads the event without checking event.origin, so any website can send it messages: compare the origin with === against the allowed origins first.";
const SUBSTRING =
  "A substring check accepts https://evil-company.com: compare the message origin with === against the allowed origins.";
const LOOSE =
  "This origin pattern accepts other hosts: start it with ^https://, escape each dot (\\.) and match a subdomain with a class such as [a-z0-9-]+, not . or .*.";
const UNANCHORED =
  "An unanchored regex accepts https://company.com.evil.net: anchor the origin pattern with ^ and $, or compare with ===.";

/** Whether `node` is the origin of a `message` event: `event.origin`, `{ origin }` or a const copy. */
function isMessageOrigin(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
): boolean {
  let current = unwrap(node);
  for (let step = 0; step < 5 && current; step++) {
    if (current.kind === "JS_STATIC_MEMBER_EXPRESSION") {
      const [event, property] = current.children();
      return (
        property?.text === "origin" &&
        isHandlerParameter(declarationOf(event, model))
      );
    }
    const binding = declarationOf(current, model);
    if (!binding) return false;
    const property = binding.parent;
    const destructured =
      (property?.kind === "JS_OBJECT_BINDING_PATTERN_SHORTHAND_PROPERTY" &&
        binding.text === "origin") ||
      (property?.kind === "JS_OBJECT_BINDING_PATTERN_PROPERTY" &&
        property.children()[0]?.text === "origin");
    if (destructured) return isHandlerParameter(binding);
    current = constInitializer(binding);
  }
  return false;
}

/** Whether a binding is (or is destructured from) the first parameter of a `message` handler. */
function isHandlerParameter(binding: AnyJsAstNode | undefined): boolean {
  const fn = firstParameterOwner(binding);
  return !!fn && isMessageHandler(fn);
}

/** Whether `addEventListener('message', <arg>)` or `onmessage = <arg>`. */
function handlerOf(node: AnyJsAstNode): AnyJsAstNode | undefined {
  if (node.kind === "JS_CALL_EXPRESSION") {
    if (!/(^|\.)addEventListener$/.test(node.callee?.text ?? ""))
      return undefined;
    const [type, handler] = callArguments(node);
    return stringValue(type) === "message" ? unwrap(handler) : undefined;
  }
  if (node.kind === "JS_ASSIGNMENT_EXPRESSION") {
    const target = node.children()[0];
    const right = node.children().at(-1);
    return /(^|\.)onmessage$/.test(target?.text ?? "")
      ? unwrap(right)
      : undefined;
  }
  return undefined;
}

function isMessageHandler(fn: AnyJsAstNode): boolean {
  const call = fn.parent?.parent?.parent;
  if (call && sameKindAndText(handlerOf(call), fn)) return true;
  if (fn.parent && sameKindAndText(handlerOf(fn.parent), fn)) return true;
  // A named handler: `function onMessage(event) {}` and `addEventListener('message', onMessage)`.
  const name = functionName(fn);
  const root = fn.ancestors().at(-1);
  if (!name || !root) return false;
  for (const candidate of descendants(root)) {
    const handler = handlerOf(candidate);
    if (handler?.kind === "JS_IDENTIFIER_EXPRESSION" && handler.text === name)
      return true;
  }
  return false;
}

/**
 * What is wrong with an origin regex literal (directly or through a const): an
 * alternative without ^ and $ (UNANCHORED), or one that is not tied to https:// or
 * has an unescaped `.` that matches any character (LOOSE). Undefined when fine.
 */
function regexWeakness(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
): string | undefined {
  const regex = resolveConst(node, model);
  if (regex?.kind !== "JS_REGEX_LITERAL_EXPRESSION") return undefined;
  const end = regex.text.lastIndexOf("/");
  const pattern = regex.text.slice(1, end);
  const https = regex.text.slice(end + 1).includes("i") ? /https:/i : /https:/;
  const alts = alternatives(pattern);
  if (
    alts.some((alt) => !alt.startsWith("^") || !/(^|[^\\])(\\\\)*\$$/.test(alt))
  )
    return UNANCHORED;
  if (alts.some((alt) => !https.test(alt) || hasWildcardDot(alt))) return LOOSE;
  return undefined;
}

/** Whether a pattern has a `.` outside a character class that is not escaped. */
function hasWildcardDot(pattern: string): boolean {
  let inClass = false;
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === "\\") i++;
    else if (inClass) inClass = c !== "]";
    else if (c === "[") inClass = true;
    else if (c === ".") return true;
  }
  return false;
}

/** The top-level alternatives of a regex pattern (split on `|` outside groups and classes). */
function alternatives(pattern: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let inClass = false;
  let start = 0;
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === "\\") i++;
    else if (inClass) inClass = c !== "]";
    else if (c === "[") inClass = true;
    else if (c === "(") depth++;
    else if (c === ")") depth--;
    else if (c === "|" && depth === 0) {
      out.push(pattern.slice(start, i));
      start = i + 1;
    }
  }
  out.push(pattern.slice(start));
  return out;
}

/** The function a handler expression is: inline, a function declaration or a const bound to one. */
function handlerFunction(
  handler: AnyJsAstNode,
  model: SemanticModel,
): AnyJsAstNode | undefined {
  if (isFunction(handler)) return handler;
  const binding = declarationOf(handler, model);
  if (binding?.parent && isFunction(binding.parent)) return binding.parent;
  const init = constInitializer(binding);
  return init && isFunction(init) ? init : undefined;
}

const EQUALITY = new Set(["===", "!==", "==", "!="]);

/**
 * Whether a `message` handler reads its event but never its origin. Only plain reads
 * count against it (`event.data`, `{ data }`): reading `origin`, comparing `source`
 * with ===, or any other use of the event (passed to a function, copied, destructured
 * into a variable) is taken as a check, since the check may happen there.
 */
function readsDataButNotOrigin(
  handler: AnyJsAstNode,
  model: SemanticModel,
): boolean {
  const fn = handlerFunction(handler, model);
  const parameter = fn && firstParameter(fn);
  if (!parameter) return false;
  if (parameter.kind === "JS_OBJECT_BINDING_PATTERN") {
    const keys: string[] = [];
    for (const d of descendants(parameter)) {
      const owner = d
        .ancestors()
        .find((a) => a.kind === "JS_OBJECT_BINDING_PATTERN");
      if (!sameKindAndText(owner, parameter)) continue; // a nested pattern
      if (d.kind === "JS_OBJECT_BINDING_PATTERN_REST") return false;
      if (d.kind === "JS_OBJECT_BINDING_PATTERN_SHORTHAND_PROPERTY")
        keys.push(d.text.trim());
      else if (d.kind === "JS_OBJECT_BINDING_PATTERN_PROPERTY")
        keys.push(d.children()[0]?.text.trim() ?? "");
    }
    return (
      keys.length > 0 && !keys.some((k) => k === "origin" || k === "source")
    );
  }
  if (parameter.kind !== "JS_IDENTIFIER_BINDING") return false;
  const references = model.asBinding(parameter)?.allReferences() ?? [];
  if (references.length === 0) return false;
  return references.every((reference) => {
    const expression = reference.syntax().parent;
    const member = expression?.parent;
    if (
      expression?.kind !== "JS_IDENTIFIER_EXPRESSION" ||
      member?.kind !== "JS_STATIC_MEMBER_EXPRESSION" ||
      !sameKindAndText(member.children()[0], expression)
    )
      return false;
    const name = member.children()[1]?.text.trim();
    if (name === "origin") return false;
    const parent = member.parent;
    if (
      name === "source" &&
      parent?.kind === "JS_BINARY_EXPRESSION" &&
      EQUALITY.has(parent.operatorToken ?? "")
    )
      return false;
    return true;
  });
}
