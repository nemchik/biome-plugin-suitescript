import type { AnyJsAstNode, SemanticModel } from "@biomejs/runtime/plugin";
import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calleeText, isFunction } from "../lib/ast.ts";
import {
  bareValue,
  isCaughtValue,
  resolveConst,
  sameKindAndText,
  TYPE_ASSERTIONS,
} from "../lib/bindings.ts";
import { classify } from "../lib/classify.ts";
import { isEntryPoint } from "../lib/entry-point-lookup.ts";
import { mayLog } from "../lib/log.ts";
import { callArguments } from "../lib/options.ts";

const WRITE = /response\.(write|writeLine)$/i;

/** Whether `node` is inside the arguments of a `response.write`/`writeLine` call. */
const isWritten = (node: AnyJsAstNode) =>
  node
    .ancestors()
    .some((a) => a.kind === "JS_CALL_EXPRESSION" && WRITE.test(calleeText(a)));

/**
 * Whether `node` is returned from a RESTlet entry point: inside a `return` (or a
 * concise arrow body) of a function that has the name of one of `entryPoints` (`get`,
 * `post`, `put`, `delete`) or is returned under it, not of a function nested in it.
 */
function isReturnedFrom(
  node: AnyJsAstNode,
  entryPoints: string[],
  model: SemanticModel,
): boolean {
  let returned = false;
  for (const ancestor of node.ancestors()) {
    if (ancestor.kind === "JS_RETURN_STATEMENT") returned = true;
    if (!isFunction(ancestor)) continue;
    const concise =
      ancestor.kind === "JS_ARROW_FUNCTION_EXPRESSION" &&
      ancestor.children().at(-1)?.kind !== "JS_FUNCTION_BODY";
    return (
      (returned || concise) &&
      isEntryPoint(ancestor, model, (name) => entryPoints.includes(name))
    );
  }
  return false;
}

/** Whether `node` is `JSON.stringify(e)` of a caught value `e`. */
function isSerialisedError(node: AnyJsAstNode): boolean {
  if (node.kind !== "JS_CALL_EXPRESSION") return false;
  if (calleeText(node) !== "JSON.stringify") return false;
  const first = callArguments(node)[0];
  return (
    first?.kind === "JS_IDENTIFIER_EXPRESSION" &&
    isCaughtValue(node, first.text.trim())
  );
}

/** Whether `node` is the identifier of a caught value, also through a cast (`(e as Error)`). */
function isCaughtIdentifier(node: AnyJsAstNode | undefined): boolean {
  const value = bareValue(node);
  return (
    value?.kind === "JS_IDENTIFIER_EXPRESSION" &&
    isCaughtValue(value, value.text.trim())
  );
}

/**
 * Whether `node` turns a caught value `e` into a string: `String(e)`, `e.toString()`,
 * a template element `${e}`, or a `+` with `e` on either side.
 */
function isStringifiedError(node: AnyJsAstNode): boolean {
  if (node.kind === "JS_CALL_EXPRESSION") {
    const { callee } = node;
    if (callee?.kind === "JS_STATIC_MEMBER_EXPRESSION")
      return (
        callee.member?.text === "toString" && isCaughtIdentifier(callee.object)
      );
    return (
      callee?.text === "String" && isCaughtIdentifier(callArguments(node)[0])
    );
  }
  if (node.kind === "JS_TEMPLATE_ELEMENT") {
    return node.children().some(isCaughtIdentifier);
  }
  if (node.kind === "JS_BINARY_EXPRESSION" && node.operatorToken === "+") {
    return isCaughtIdentifier(node.left) || isCaughtIdentifier(node.right);
  }
  return false;
}

/** The string methods that only test the text: their result holds none of it. */
const TESTS = [
  "charCodeAt",
  "codePointAt",
  "endsWith",
  "includes",
  "indexOf",
  "lastIndexOf",
  "localeCompare",
  "search",
  "startsWith",
];

/** What stands around a string without changing that its text is there. */
const KEEPS_TEXT = [
  "JS_PARENTHESIZED_EXPRESSION",
  "JS_TEMPLATE_ELEMENT",
  "JS_TEMPLATE_ELEMENT_LIST",
  "JS_TEMPLATE_EXPRESSION",
  "TS_NON_NULL_ASSERTION_EXPRESSION",
  ...TYPE_ASSERTIONS,
];

/**
 * Whether `value` is `part` of the node around it and not one of its `others`. Two parts
 * with the same text can't be told apart (sameKindAndText), so then it is not.
 */
const isOnly = (
  value: AnyJsAstNode,
  part: AnyJsAstNode | undefined,
  ...others: (AnyJsAstNode | undefined)[]
): boolean =>
  sameKindAndText(value, part) &&
  !others.some((other) => sameKindAndText(value, other));

/** Whether `call` only tests its argument: `Boolean(text)`, or `/x/.test(text)` on a regex literal or a `const` one. */
function isTestCall(
  call: AnyJsAstNode | undefined,
  model: SemanticModel,
): boolean {
  if (call?.kind !== "JS_CALL_EXPRESSION") return false;
  const { callee } = call;
  if (callee?.kind !== "JS_STATIC_MEMBER_EXPRESSION")
    return callee?.text === "Boolean";
  return (
    callee.member?.text === "test" &&
    resolveConst(callee.object, model)?.kind === "JS_REGEX_LITERAL_EXPRESSION"
  );
}

/**
 * Whether the string `node` makes is only tested, so its text is not in the result: it is
 * compared (`=== "x"`), measured (`.length`), given to a method in TESTS, a regex's
 * `test`, `!` or `Boolean`, the condition of a `?:`, or a key (`MESSAGES[text]`). Any
 * other method (`.trim()`), a `+` and a template are followed to what is done with their
 * result, but not `split`: a method of its array can have a string method's name.
 */
function isOnlyTested(node: AnyJsAstNode, model: SemanticModel): boolean {
  let value = node;
  for (let user = node.parent; user; user = value.parent) {
    if (user.kind === "JS_BINARY_EXPRESSION") {
      if (user.operatorToken !== "+") return true;
    } else if (user.kind === "JS_STATIC_MEMBER_EXPRESSION") {
      const name = user.member?.text ?? "";
      const call = user.parent;
      if (call?.kind !== "JS_CALL_EXPRESSION") return name === "length";
      if (TESTS.includes(name)) return true;
      if (name === "split") return false;
      user = call;
    } else if (user.kind === "JS_COMPUTED_MEMBER_EXPRESSION") {
      return isOnly(value, user.member, user.object);
    } else if (user.kind === "JS_CONDITIONAL_EXPRESSION") {
      return isOnly(value, user.test, user.consequent, user.alternate);
    } else if (user.kind === "JS_UNARY_EXPRESSION") {
      return user.operatorToken === "!";
    } else if (user.kind === "JS_CALL_ARGUMENT_LIST") {
      return isTestCall(user.parent?.parent, model);
    } else if (!KEEPS_TEXT.includes(user.kind)) return false;
    value = user;
  }
  return false;
}

/** Whether `node` is inside the arguments of a `log` call, or of what may be one. */
const isLogged = (node: AnyJsAstNode, model: SemanticModel): boolean =>
  node
    .ancestors()
    .some((a) => a.kind === "JS_CALL_EXPRESSION" && mayLog(a, model));

// Tier 0: docs/adr/0005-guessing-rules-are-in-no-preset.md.
// Oracle's OWASP skill: "Returning stack traces, internal IDs, script file paths,
// or record structure details in error responses gives attackers a map of the
// system." Reported only in a file that declares `@NScriptType Suitelet` or `Restlet`:
// a `.stack` read inside the arguments of `response.write`/`writeLine`, or, in a
// RESTlet, returned from an entry point (`get`, `post`, `put`, `delete`, matched by
// name or by the name the module returns, exports or sets it on `exports` under) (#40). An untagged file gets nothing: inferring its type, or reading
// `response` by name in an unknown script, is a guess (ADR 0005). With the declared
// type the rule no longer guesses, so it is in `recommended`.
// A serialised error counts too: `JSON.stringify(e)` of a caught value, written or
// returned the same way. A SuiteScriptError serialises with its `stack` (an array,
// also inside `cause` for a platform error), while a native Error serialises to `{}`
// (docs/verification/results/error-serialisation.md); a catch can see either, and
// NetSuite's own calls throw SuiteScriptErrors. A caught error turned into a string
// (`String(e)`, `${e}`, `"..." + e`, `e.toString()`) counts as well, written or returned:
// a NetSuite error's string form is the same JSON, stack included, while a plain error's
// is its name and message (docs/verification/results/suitelet-write-error.md,
// error-string-forms.md). The rule can't tell which was caught, so the message says the
// text "may" carry the stack. The maintainer decided to report the returned ones (#305).
// Text that is only tested (isOnlyTested) or logged is not sent, so it is not reported.
// Every other use is, known or not: `String(e).trim()`, `String(e).split("\n")[0]` (#305).
// A bare error passed to `write` (as `options` or as `output`) is not reported: `write`
// throws WRONG_PARAMETER_TYPE, so nothing reaches the client (suitelet-write-error.md).
// Logging `e.stack` is allowed (C-024, not testable), so a logged stack is not reported.
// ADR 0013: `warn`, at the OWASP skill's level for verbose errors (OSCP-021,
// Medium). Its quick reference rates stack traces High (P32); `SKILL.md` outranks it:
// docs/verification/contradictions.md, C-035 (not testable).
export const noStackInResponse = defineRule({
  query: ast(
    "JS_STATIC_MEMBER_EXPRESSION",
    "JS_CALL_EXPRESSION",
    "JS_TEMPLATE_ELEMENT",
    "JS_BINARY_EXPRESSION",
    { semantic: true },
  ),
  run(node, { model }) {
    const serialised = isSerialisedError(node);
    const stringified = !serialised && isStringifiedError(node);
    const stack =
      node.kind === "JS_STATIC_MEMBER_EXPRESSION" &&
      node.children()[1]?.text === "stack";
    if (!serialised && !stringified && !stack) return;
    const type = classify(node).declaredType;
    if (type?.name !== "Suitelet" && type?.name !== "Restlet") return;
    const restletReturn =
      type.name === "Restlet" && isReturnedFrom(node, type.entryPoints, model);
    if (!isWritten(node) && !restletReturn) return;
    if (stringified && (isOnlyTested(node, model) || isLogged(node, model)))
      return;
    registerDiagnostic(
      node,
      "warning",
      serialised
        ? "A serialised NetSuite error carries its stack trace: send only the message (e.message)."
        : stringified
          ? "A caught error turned into a string may carry its stack, as a NetSuite error's does: send only the message (e.message)."
          : "Do not send a stack trace to the client.",
    );
  },
});
