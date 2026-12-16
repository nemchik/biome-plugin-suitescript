import {
  type AnyJsAstNode,
  ast,
  defineRule,
  registerDiagnostic,
} from "@biomejs/runtime/plugin";
import { inSuiteScriptModule } from "../lib/suitescript.ts";

// Tier 1: Oracle's upgrade skill, `references/conversion-guide.md` ("Step 7: Error
// Handling Conversion", "Property Mapping"): "`e instanceof nlobjError` |
// `e.type === 'error.SuiteScriptError'` or check for `e.name`"; and `SKILL.md`
// (error handling, "Key changes"): "`instanceof nlobjError` → check `e.name` or
// `e.type === 'error.SuiteScriptError'`."
//
// Tier 2: the type definitions, `N/error.d.ts` (commit 47f9069,
// https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/N/error.d.ts#L16-L22):
// "It is a plain object, not an instance of Error, so `error instanceof Error` is
// false for one (verified on NetSuite 2026.2)." Its `type` member (#L55-L60): "It
// tells a SuiteScriptError from other values a script may catch, as `instanceof
// Error` cannot: `if (e.type === 'error.SuiteScriptError')` narrows to one."
//
// Verified by the type definitions repository on 2026.2, in a deployed Suitelet
// (https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/verification/results/error-suitescripterror-shape.md):
// every error from `error.create`, `file.load`, `https.get`, `query.runSuiteQL`,
// `record.load`, `record.save` and `search.lookupFields` (and their promise forms)
// had the constructor `SuiteScriptError` and was not an instance of `Error`. Not
// verified: client scripts, and a `UserEventError`.
//
// Severity `warn`, in `recommended` (ADR 0013, maintainer decision on #215): the
// claim is always true, since a SuiteScriptError fails `instanceof Error`; what is
// uncertain is intent, as a `catch` can also see a plain JavaScript error, for
// which the test is right. So it is often a silent bug but not certainly one, and
// it is not a guessing rule under ADR 0005, so it belongs in a preset.
export const noErrorInstanceof = defineRule({
  query: ast("JS_INSTANCEOF_EXPRESSION"),
  run(node) {
    const { left, right } = node;
    if (right?.kind !== "JS_IDENTIFIER_EXPRESSION" || right.text !== "Error")
      return;
    if (left?.kind !== "JS_IDENTIFIER_EXPRESSION") return;
    const name = left.text.trim();
    if (!isCaughtValue(node, name) || !inSuiteScriptModule(node)) return;
    registerDiagnostic(
      node,
      "warning",
      `NetSuite errors are not instances of Error, so \`${name} instanceof Error\` is false for them; check \`${name}.type === 'error.SuiteScriptError'\`.`,
    );
  },
});

/** Whether `name` is the parameter of a `catch` clause around `node`. */
function isCaughtValue(node: AnyJsAstNode, name: string): boolean {
  return node.ancestors().some((ancestor) => {
    if (ancestor.kind !== "JS_CATCH_CLAUSE") return false;
    const binding = ancestor.declaration?.binding;
    return (
      binding?.kind === "JS_IDENTIFIER_BINDING" && binding.text.trim() === name
    );
  });
}
