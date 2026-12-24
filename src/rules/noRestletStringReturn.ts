import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { calleeText, isAnyFunction } from "../lib/ast.ts";
import { classify } from "../lib/classify.ts";
import { isEntryPoint } from "../lib/entry-point-lookup.ts";
import { defineRule } from "../lib/file.ts";
import { fileComments, suiteScript20Tag } from "../lib/tags.ts";

/** Whether `node` is an expression that is a string: a literal, an untagged template or `JSON.stringify(...)`. */
function isString(node: AnyJsAstNode): boolean {
  if (node.kind === "JS_STRING_LITERAL_EXPRESSION") return true;
  if (node.kind === "JS_TEMPLATE_EXPRESSION") return node.text.startsWith("`");
  if (node.kind === "JS_PARENTHESIZED_EXPRESSION") {
    const inner = node.children().find((c) => c.kind.endsWith("EXPRESSION"));
    return !!inner && isString(inner);
  }
  return (
    node.kind === "JS_CALL_EXPRESSION" && calleeText(node) === "JSON.stringify"
  );
}

// Tier 3 (Oracle help, "String Differences for RESTlet Post Method", subsect_159526606165,
// under "Differences Between SuiteScript 2.0 and SuiteScript 2.1"): in 2.0 "the
// JSON.stringify() function is added to the return value" and in 2.1 it is not, so a
// 2.0 RESTlet that returns JSON.stringify(...) sends its caller a doubly encoded string.
// The same page group's "RESTlet Return Type Difference" (subsect_159709238413) words it
// differently (C-029). Verified by hand (docs/verification/results/restlet-string-return.md,
// C-029): for a request with `Content-Type: application/json`, a 2.0 RESTlet JSON-encodes
// a returned string once more (GET and POST), and 2.1 sends it as is; with `text/plain`
// both send it raw, and a returned object is the same in both. Retagging the file to 2.1,
// or the 2028.1 default that runs 2.0/2.x server scripts as 2.1, silently changes what
// JSON callers receive, so the rule is `error` (ADR 0013). Tier 0, ADR 0004 assumes 2.1
// only; like noSuiteScript21OnlyModule, this rule exists to flag what a 2.0 tag means, so
// it reports only files tagged `@NApiVersion 2.0` or `2.x` that declare
// `@NScriptType Restlet`: in 2.1 returning a string is the normal idiom. It sees a
// `return` of a string literal, an untagged template literal or a `JSON.stringify(...)`
// call directly in an entry point (`get`, `post`, `put`, `delete`, matched by name or by the
// name the module returns, exports or sets it on `exports` under), not in a function nested in it, nor a string built any other way.
export const noRestletStringReturn = defineRule({
  query: ast("JS_RETURN_STATEMENT", { semantic: true }),
  run(node, { model }) {
    const value = node.children().find((c) => c.kind.endsWith("EXPRESSION"));
    if (!value || !isString(value)) return;
    const type = classify(node).declaredType;
    if (type?.name !== "Restlet") return;
    const fn = node.ancestors().find(isAnyFunction);
    const isWanted = (name: string) => type.entryPoints.includes(name);
    if (!fn || !isEntryPoint(fn, model, isWanted)) return;
    const tag = suiteScript20Tag(fileComments(node));
    if (!tag) return;
    registerDiagnostic(
      value,
      "error",
      `This file is tagged @NApiVersion ${tag.value}: a string returned from a RESTlet reaches callers that send Content-Type application/json JSON-encoded a second time, and SuiteScript 2.1 sends it as is. Retagging it to 2.1, or running it as 2.1, silently changes the response: return an object instead, or update the callers when you retag.`,
    );
  },
});
