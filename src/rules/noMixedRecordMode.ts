import type { AnyJsAstNode, SemanticModel } from "@biomejs/runtime/plugin";
import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { declarationOf, initializerOf, unwrap } from "../lib/bindings.ts";
import { moduleCall } from "../lib/module-calls.ts";
import { optionsObject, propertyValue } from "../lib/options.ts";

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

const MAKERS = new Set(["copy", "create", "load", "transform"]);

/**
 * The mode of the record an N/record `create`/`load`/`copy`/`transform` call
 * returns: `isDynamic: true` is dynamic, a missing or `false` one standard.
 * Undefined for any other call or a mode that is not a literal.
 */
function modeOf(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
): "dynamic" | "standard" | undefined {
  if (node?.kind !== "JS_CALL_EXPRESSION") return undefined;
  if (node.callee?.text.endsWith(".promise")) return undefined;
  const call = moduleCall(node, model);
  if (call?.module !== "N/record" || !MAKERS.has(call.fn)) return undefined;
  const options = optionsObject(node);
  if (!options) return undefined;
  const value = propertyValue(options, "isDynamic")?.text;
  if (value === undefined || value === "false") return "standard";
  return value === "true" ? "dynamic" : undefined;
}

/** The record a receiver holds: the call itself, or a never-reassigned variable's initializer. */
function recordCall(
  receiver: AnyJsAstNode | undefined,
  model: SemanticModel,
): AnyJsAstNode | undefined {
  const node = unwrap(receiver);
  if (node?.kind === "JS_CALL_EXPRESSION") return node;
  const binding = declarationOf(node, model);
  if (
    !binding ||
    (model
      .asBinding(binding as Parameters<SemanticModel["asBinding"]>[0])
      ?.allWrites().length ?? 1) > 0
  )
    return undefined;
  return initializerOf(binding);
}

// Tier 1, Oracle's upgrade skill. references/breaking-changes.md, "8. Dynamic vs
// Standard Record Mode", "Common Mistake": "Mixing dynamic and standard mode methods
// on the same record", with `setSublistValue()` on an `isDynamic: true` record marked
// "WRONG — setSublistValue() is for standard mode only" and "CORRECT for dynamic mode
// — use selectNewLine/setCurrentSublistValue/commitLine"; the standard-mode sample
// says "Direct line access by index — no selectLine/commitLine".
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
