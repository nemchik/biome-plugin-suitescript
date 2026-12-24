import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calledMember, calleeText } from "../lib/ast.ts";
import { declarationOf, initializerOf, unwrap } from "../lib/bindings.ts";
import { classify } from "../lib/classify.ts";
import { defineRule } from "../lib/file.ts";
import { callArguments } from "../lib/options.ts";

// Tier 3 (Oracle help, "Error Object Properties", subsect_158755291553, under "Differences
// Between SuiteScript 2.0 and SuiteScript 2.1"): "If you pass an argument to the Error
// object constructor, the string representation in SuiteScript 2.0 includes the argument
// as the value of the message property. The string representation in SuiteScript 2.1
// does not include the message property." The page also says "If you change the value
// of this property after the Error object is created, the property remains
// non-enumerable." Its advice: "For error messages, create Error objects with no
// arguments."
// Verified at 2026.2 under 2.1 (docs/verification/results/error-serialisation.md, D-02):
// `JSON.stringify(new Error('m'))` and an engine TypeError give `{}`, so the message is
// lost. Against Oracle's page, a `message` assigned after construction IS serialised
// (`{ message }`), so that form is not reported. The 2.0 side was not run.
// The message is silently lost, so the rule is `error` (ADR 0013), whatever the file's
// @NApiVersion: a 2.0 server script runs as 2.1 once the account preference or the
// 2028.1 default applies.
// Only what Oracle's page covers is reported: `JSON.stringify` of a `new Error(...)` (or
// another native error constructor) with an argument, inline or through a variable it
// initialises. A catch parameter is left alone, a known gap:
// docs/verification/results/error-serialisation.md verified that an engine TypeError
// serialises to `{}` and loses its message (other engine errors, such as the SyntaxError
// `JSON.parse` throws, are native errors too, but were not run), while a
// SuiteScriptError (what NetSuite's own calls throw) serialises with its message and its
// stack. The rule cannot tell which of the two a catch parameter holds, so it reports
// neither; noStackInResponse reports sending a SuiteScriptError's stack to a caller.
// Oracle's page is about server execution, so a module inferred as a client script is
// left alone; a library is checked, since a server script may load it.
const ERROR_WITH_ARGUMENT =
  /^new\s+(Error|EvalError|RangeError|ReferenceError|SyntaxError|TypeError|URIError)\s*\((?!\s*\))/;

export const noErrorStringify = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    if (calledMember(node) !== "stringify") return;
    if (calleeText(node) !== "JSON.stringify") return;
    const first = callArguments(node)[0];
    const error = initializerOf(declarationOf(first, model)) ?? unwrap(first);
    if (!first || !error || !ERROR_WITH_ARGUMENT.test(error.text)) return;
    if (classify(node).side === "client") return;
    registerDiagnostic(
      first,
      "error",
      "JSON.stringify() drops the message of an Error created with an argument in SuiteScript 2.1; serialise { name, message } explicitly.",
    );
  },
});
