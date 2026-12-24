import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { defineRule } from "../lib/file.ts";
import { modeOf, recordCall } from "../lib/record-mode.ts";

/** Sublist methods a standard-mode record lacks (each a TypeError when called). */
const DYNAMIC_ONLY = new Set([
  "cancelLine",
  "commitLine",
  "getCurrentSublistValue",
  "selectLine",
  "selectNewLine",
  "setCurrentSublistValue",
]);

/** Sublist methods a dynamic-mode record lacks. */
const STANDARD_ONLY = new Set(["setSublistValue"]);

// Tier 1, Oracle's upgrade skill. references/breaking-changes.md, "8. Dynamic vs
// Standard Record Mode", "Common Mistake": "Mixing dynamic and standard mode methods
// on the same record", with `setSublistValue()` on an `isDynamic: true` record marked
// "WRONG -- setSublistValue() is for standard mode only" and "CORRECT for dynamic mode
// -- use selectNewLine/setCurrentSublistValue/commitLine"; the standard-mode sample
// says "Direct line access by index -- no selectLine/commitLine".
// Verified (docs/verification/results/record-mode-mismatch.md): on a standard-mode
// record `selectLine`, `selectNewLine`, `setCurrentSublistValue`,
// `getCurrentSublistValue`, `commitLine` and `cancelLine` are not functions, and on a
// dynamic-mode record `setSublistValue` is not one: each call throws a TypeError (the
// skill names `SSS_INVALID_API_USAGE`, which the platform does not throw). So the rule
// is `error`, in `recommended` (ADR 0013). `getSublistValue` and `insertLine` work in
// both modes and are not reported; methods the probe did not call are left out.
// Detection: a call to one of those methods on the record an N/record `create`,
// `load`, `copy` or `transform` returns, chained or through a variable that is never
// reassigned, when `isDynamic` is missing or a literal.
export const noMixedRecordMode = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const callee = node.callee;
    if (callee?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return;
    const [receiver, member] = callee.children();
    const method = member?.text ?? "";
    if (!DYNAMIC_ONLY.has(method) && !STANDARD_ONLY.has(method)) return;
    const mode = modeOf(recordCall(receiver, model), model);
    const wrong =
      (mode === "standard" && DYNAMIC_ONLY.has(method)) ||
      (mode === "dynamic" && STANDARD_ONLY.has(method));
    if (!wrong) return;
    registerDiagnostic(
      member ?? node,
      "error",
      mode === "standard"
        ? `A standard-mode record has no '${method}()' (it throws a TypeError): use the line-index methods, or create the record with isDynamic: true.`
        : `A dynamic-mode record has no '${method}()' (it throws a TypeError): use selectLine/selectNewLine, setCurrentSublistValue and commitLine.`,
    );
  },
});
