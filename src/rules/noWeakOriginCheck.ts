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
  resolveConst,
  sameKindAndText,
  unwrap,
} from "../lib/bindings.ts";
import { callArguments, stringValue } from "../lib/options.ts";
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
// and presets"), so it is in `recommended`. The rule does not guess: it reads only
// the `origin` of a `message` handler's event (an `addEventListener('message', ...)`
// callback or an `onmessage` handler), so `location.origin` and other origins are
// left alone. It reports `includes` and `indexOf` on that origin, and a regex
// literal (directly or through a `const`) that does not anchor every alternative
// with `^` and `$`. This is a recommendation; there is no platform claim to verify.
export const noWeakOriginCheck = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const callee = node.callee;
    if (callee?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return;
    const [object, member] = callee.children();
    if (!object || !member) return;
    const first = callArguments(node)[0];

    if (member.text === "includes" || member.text === "indexOf") {
      if (isMessageOrigin(object, model))
        registerDiagnostic(node, "error", SUBSTRING);
    } else if (member.text === "match" || member.text === "search") {
      if (isMessageOrigin(object, model) && isUnanchored(first, model))
        registerDiagnostic(node, "error", UNANCHORED);
    } else if (member.text === "test") {
      if (isMessageOrigin(first, model) && isUnanchored(object, model))
        registerDiagnostic(node, "error", UNANCHORED);
    }
  },
});

const SUBSTRING =
  "A substring check accepts https://evil-company.com: compare the message origin with === against the allowed origins.";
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
  if (!binding) return false;
  const fn = binding.ancestors().find(isFunction);
  if (!fn) return false;
  const parameter = binding
    .ancestors()
    .find((a) => a.kind === "JS_FORMAL_PARAMETER" || sameKindAndText(a, fn));
  const isFirst =
    parameter && sameKindAndText(parameter, fn)
      ? sameKindAndText(binding.parent, fn) // `event => ...`
      : sameKindAndText(parameter?.parent?.children()[0], parameter);
  return isFirst && isMessageHandler(fn);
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

/** Whether `node` is (or is a const bound to) a regex literal with an unanchored alternative. */
function isUnanchored(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
): boolean {
  const regex = resolveConst(node, model);
  if (regex?.kind !== "JS_REGEX_LITERAL_EXPRESSION") return false;
  const pattern = regex.text.slice(1, regex.text.lastIndexOf("/"));
  return alternatives(pattern).some(
    (alt) => !alt.startsWith("^") || !/(^|[^\\])(\\\\)*\$$/.test(alt),
  );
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
