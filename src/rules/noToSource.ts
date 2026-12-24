import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";

// Tier 3 (Oracle help, "The toSource Method", subsect_159526567170, under "Differences
// Between SuiteScript 2.0 and SuiteScript 2.1"): "In SuiteScript 2.0, a script that
// includes the toSource method for an object executes without error. In SuiteScript 2.1,
// an error is thrown for any script that includes the toSource method for an object."
// Its sample's 2.1 result: "An error is thrown indicating toSource is not a valid function."
// The code throws, so the rule is `error` (ADR 0013) whatever the file's @NApiVersion: a
// 2.0 server script runs as 2.1 once the account preference or the 2028.1 default applies.
// Verified on the server (docs/verification/results/to-source.md): in a 2.1 server script
// Object/Array/Function.prototype.toSource are undefined and a call throws TypeError.
// Client scripts are reported too, since Oracle says "any script" and they run in the
// user's browser. Seen there: a deployed 2.1 client script had no
// Object.prototype.toSource (docs/verification/results/client-globals-and-record-id.md).
// That the call throws in a client script, and in every browser, is unverified.
export const noToSource = defineRule({
  query: ast("JS_CALL_EXPRESSION"),
  run(node) {
    const callee = node.callee;
    if (callee?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return;
    if (callee.children()[1]?.text !== "toSource") return;
    registerDiagnostic(
      node,
      "error",
      "toSource() throws in SuiteScript 2.1; use JSON.stringify() or toString() instead.",
    );
  },
});
