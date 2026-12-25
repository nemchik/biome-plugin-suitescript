import type {
  AnyJsAstNode,
  JsCallExpression,
  JsNodeByKind,
  SemanticModel,
} from "@biomejs/runtime/plugin";
import { ast, nodeKinds, registerDiagnostic } from "@biomejs/runtime/plugin";
import { ANY_FUNCTION_KINDS, calledMember, calleeText } from "../lib/ast.ts";
import {
  bareValue,
  isCaughtValue,
  isOnlyPart,
  isTestedBy,
  resolveConst,
  TYPE_ASSERTIONS,
} from "../lib/bindings.ts";
import { classify } from "../lib/classify.ts";
import { isEntryPoint } from "../lib/entry-point-lookup.ts";
import { defineRule } from "../lib/file.ts";
import { mayLog } from "../lib/log.ts";
import { callArguments } from "../lib/options.ts";
import { FILE_ROOTS } from "../lib/tags.ts";
import { isOwnObject } from "../lib/traced-object.ts";

const WRITE = /response\.(write|writeLine)$/i;
/** The methods of a `log` or a response. */
const LOGS_OR_WRITES = /^(audit|debug|emergency|error|write|writeline)$/i;

/** What can make a text (`isSerialisedError`, `isStringifiedError`, `.stack`). */
const TEXTS = nodeKinds(
  "JS_BINARY_EXPRESSION",
  "JS_CALL_EXPRESSION",
  "JS_STATIC_MEMBER_EXPRESSION",
  "JS_TEMPLATE_ELEMENT",
);
const TEXTS_AND_AROUND = TEXTS.union(
  nodeKinds(
    "JS_RETURN_STATEMENT",
    ...(ANY_FUNCTION_KINDS as (keyof JsNodeByKind)[]),
  ),
);

/** Whether `call` writes to something named like a response, but not one of the project's own objects. */
const writesResponse = (
  call: JsCallExpression,
  model: SemanticModel,
): boolean =>
  WRITE.test(calleeText(call)) &&
  !isOwnObject(call.callee?.children()[0], model);

/** Whether `node` says if what is inside it is sent: a function, a `return`, or a call that may log or write. */
const saysIfSent = (node: AnyJsAstNode): boolean =>
  node.kind === "JS_CALL_EXPRESSION"
    ? LOGS_OR_WRITES.test(calledMember(node) ?? "")
    : !TEXTS.has(node);

/**
 * Whether what is inside `around`, the nodes that say it (`saysIfSent`), outermost first, is sent
 * to the client: it is inside the arguments of a call that writes the response
 * (`writesResponse`), or returned from a RESTlet entry point, that is inside a `return` (or a
 * concise arrow body) of a function that has the name of one of `entryPoints` (`get`, `post`,
 * `put`, `delete`) or is returned under it, not of a function or a class member nested in it. What
 * is given to a `log` call, or to what may be one, is not sent.
 */
function isSent(
  around: readonly AnyJsAstNode[],
  entryPoints: string[],
  model: SemanticModel,
): boolean {
  if (around.some((a) => a.kind === "JS_CALL_EXPRESSION" && mayLog(a, model)))
    return false;
  let returned = false;
  let inner = false;
  for (const node of around.toReversed()) {
    if (node.kind === "JS_CALL_EXPRESSION") {
      if (writesResponse(node, model)) return true;
    } else if (node.kind === "JS_RETURN_STATEMENT") returned = true;
    else if (!inner) {
      inner = true;
      const concise =
        node.kind === "JS_ARROW_FUNCTION_EXPRESSION" &&
        node.children().at(-1)?.kind !== "JS_FUNCTION_BODY";
      if (
        (returned || concise) &&
        isEntryPoint(node, model, (name) => entryPoints.includes(name))
      )
        return true;
    }
  }
  return false;
}

/** Whether `node` is `JSON.stringify(e)` of a caught value `e`. */
function isSerialisedError(node: AnyJsAstNode): boolean {
  if (node.kind !== "JS_CALL_EXPRESSION") return false;
  if (calledMember(node) !== "stringify") return false;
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

/** What to report when `node` is sent; undefined when it holds no stack. */
function messageFor(node: AnyJsAstNode): string | undefined {
  if (isSerialisedError(node))
    return "A serialised NetSuite error carries its stack trace: send only the message (e.message).";
  if (isStringifiedError(node))
    return "A caught error turned into a string may carry its stack, as a NetSuite error's does: send only the message (e.message).";
  return node.kind === "JS_STATIC_MEMBER_EXPRESSION" &&
    node.member?.text === "stack"
    ? "Do not send a stack trace to the client."
    : undefined;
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
 * Whether the text `node` gives is only tested, so its text is not in the result: it is
 * compared (`=== "x"`), measured (`.length`), given to a method in TESTS, a regex's
 * `test` or `Boolean`, tested by an operator (`isTestedBy`), or a key (`MESSAGES[text]`). Any
 * other method (`.trim()`), a `+` and a template are followed to what is done with their
 * result, but not `split`: a method of its array can have a string method's name.
 */
function isOnlyTested(node: AnyJsAstNode, model: SemanticModel): boolean {
  let value = node;
  for (let user = node.parent; user; user = value.parent) {
    if (isTestedBy(value, user)) return true;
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
      return isOnlyPart(value, user.member, user.object);
    } else if (user.kind === "JS_CALL_ARGUMENT_LIST") {
      return isTestCall(user.parent?.parent, model);
    } else if (!KEEPS_TEXT.includes(user.kind)) return false;
    value = user;
  }
  return false;
}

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
// Text that is only tested (isOnlyTested) or logged is not sent, so it is not reported, a `.stack`
// and a serialised error included (#323, #386).
// Every other use is, known or not: `String(e).trim()`, `String(e).split("\n")[0]` (#305).
// A bare error passed to `write` (as `options` or as `output`) is not reported: `write`
// throws WRONG_PARAMETER_TYPE, so nothing reaches the client (suitelet-write-error.md).
// Logging `e.stack` is allowed (C-024, not testable), so a logged stack is not reported.
// `response` goes by its name, since scripts often write errors in a helper that gets it as a
// parameter, but not on one of the project's own modules or objects (#390).
// ADR 0013: `warn`, at the OWASP skill's level for verbose errors (OSCP-021,
// Medium). Its quick reference rates stack traces High (P32); `SKILL.md` outranks it:
// docs/verification/contradictions.md, C-035 (not testable).
export const noStackInResponse = defineRule({
  query: ast(...FILE_ROOTS, { semantic: true }),
  run(root, { model }) {
    const type = classify(root).declaredType;
    if (type?.name !== "Suitelet" && type?.name !== "Restlet") return;
    const returnedBy = type.name === "Restlet" ? type.entryPoints : [];
    // Kept on the way down: looking up from each text takes as long as the chain it is in.
    const around: AnyJsAstNode[] = [];
    root.walk(
      TEXTS_AND_AROUND,
      (node) => {
        const message = TEXTS.has(node) && messageFor(node);
        if (
          message &&
          isSent(around, returnedBy, model) &&
          !isOnlyTested(node, model)
        )
          registerDiagnostic(node, "warning", message);
        if (saysIfSent(node)) around.push(node);
      },
      (node) => {
        if (saysIfSent(node)) around.pop();
      },
    );
  },
});
