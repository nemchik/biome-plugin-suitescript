import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { scriptSide } from "../lib/script-side.ts";

// Tier 3 (Oracle help, "The toSource Method", subsect_159526567170, under "Differences
// Between SuiteScript 2.0 and SuiteScript 2.1"): "In SuiteScript 2.0, a script that
// includes the toSource method for an object executes without error. In SuiteScript 2.1,
// an error is thrown for any script that includes the toSource method for an object."
// Its sample's 2.1 result: "An error is thrown indicating toSource is not a valid function."
// The code throws, so the rule is `error` (ADR 0013) whatever the file's @NApiVersion: a
// 2.0 server script runs as 2.1 once the account preference or the 2028.1 default applies.
// Verified (docs/verification/results/to-source.md): in a 2.1 server script
// Object/Array/Function.prototype.toSource are undefined and a call throws TypeError.
// Oracle's page is about server execution, so a module inferred as a client script is
// left alone; a library is checked, since a server script may load it.
export const noToSource = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    const callee = node.callee;
    if (callee?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return;
    if (callee.children()[1]?.text !== "toSource") return;
    if (scriptSide(node) === "client") return;
    registerDiagnostic(
      node,
      "error",
      "toSource() throws in SuiteScript 2.1 server scripts; use JSON.stringify() or toString() instead.",
    );
  },
});
