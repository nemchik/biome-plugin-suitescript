import {
  type AnyJsAstNode,
  ast,
  defineRule,
  registerDiagnostic,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import { callArguments } from "../lib/options.ts";
import { scriptSide } from "../lib/script-side.ts";

// Tier 3 (Oracle help, "Error Object Properties", subsect_158755291553, under "Differences
// Between SuiteScript 2.0 and SuiteScript 2.1"): "If you pass an argument to the Error
// object constructor, the string representation in SuiteScript 2.0 includes the argument
// as the value of the message property. The string representation in SuiteScript 2.1
// does not include the message property." Setting `message` afterwards does not help:
// "If you change the value of this property after the Error object is created, the
// property remains non-enumerable." The page's advice: "For error messages, create Error
// objects with no arguments."
// The message is silently lost, so the rule is `error` (ADR 0013), whatever the file's
// @NApiVersion: a 2.0 server script runs as 2.1 once the account preference or the
// 2028.1 default applies. Unverified: no probe has run (docs/research/suitescript-2-0-vs-2-1.md, D-02).
// Only what Oracle's page covers is reported: `JSON.stringify` of a `new Error(...)` (or
// another native error constructor) with an argument, inline or through a variable it
// initialises. A catch parameter is left alone: it may hold a SuiteScriptError, whose
// serialisation no source describes (probe 1 of the research page, for #225, settles it).
// Oracle's page is about server execution, so a module inferred as a client script is
// left alone; a library is checked, since a server script may load it.
const ERROR_WITH_ARGUMENT =
  /^new\s+(Error|EvalError|RangeError|ReferenceError|SyntaxError|TypeError|URIError)\s*\((?!\s*\))/;

/** The expression an identifier's `const`/`let`/`var` declaration initialises it with. */
function initializer(
  node: AnyJsAstNode,
  model: SemanticModel,
): AnyJsAstNode | undefined {
  if (node.kind !== "JS_IDENTIFIER_EXPRESSION") return undefined;
  const reference = node.children()[0];
  if (reference?.kind !== "JS_REFERENCE_IDENTIFIER") return undefined;
  const declarator = model.binding(reference)?.syntax().parent;
  if (declarator?.kind !== "JS_VARIABLE_DECLARATOR") return undefined;
  return declarator
    .children()
    .find((c) => c.kind === "JS_INITIALIZER_CLAUSE")
    ?.children()[0];
}

export const noErrorStringify = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    if (node.callee?.text !== "JSON.stringify") return;
    const first = callArguments(node)[0];
    if (!first) return;
    const error = initializer(first, model) ?? first;
    if (!ERROR_WITH_ARGUMENT.test(error.text)) return;
    if (scriptSide(node) === "client") return;
    registerDiagnostic(
      first,
      "error",
      "JSON.stringify() drops the message of an Error created with an argument in SuiteScript 2.1; serialise { name, message } explicitly.",
    );
  },
});
