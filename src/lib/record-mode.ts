// The mode (standard or dynamic) of a record an N/record call returns, for the rules
// that report a method the record of that mode lacks.
import type { AnyJsAstNode, SemanticModel } from "@biomejs/runtime/plugin";
import { calleeText } from "./ast.ts";
import { declarationOf, initializerOf, unwrap } from "./bindings.ts";
import { moduleCall } from "./module-calls.ts";
import { optionsObject, propertyValue } from "./options.ts";

const MAKERS = new Set(["copy", "create", "load", "transform"]);

/**
 * The mode of the record an N/record `create`/`load`/`copy`/`transform` call
 * returns: `isDynamic: true` is dynamic, a missing or `false` one standard.
 * Undefined for any other call or a mode that is not a literal.
 */
export function modeOf(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
): "dynamic" | "standard" | undefined {
  if (node?.kind !== "JS_CALL_EXPRESSION") return undefined;
  if (calleeText(node).endsWith(".promise")) return undefined;
  const call = moduleCall(node, model);
  if (call?.module !== "N/record" || !MAKERS.has(call.fn)) return undefined;
  const options = optionsObject(node);
  if (!options) return undefined;
  const value = propertyValue(options, "isDynamic")?.text;
  if (value === undefined || value === "false") return "standard";
  return value === "true" ? "dynamic" : undefined;
}

/** The record a receiver holds: the call itself, or a never-reassigned variable's initializer. */
export function recordCall(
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
