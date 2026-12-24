// Resolves `record.load(...)`-style calls and `record.Type.X` reads to the N/ module
// the receiver is bound to by define() or import, and looks them up in the data
// generated from the type definitions.
import type {
  AnyJsAstNode,
  JsCallExpression,
  SemanticModel,
} from "@biomejs/runtime/plugin";
import { fileRoot, isAnyFunction, oneLine, withoutPromise } from "./ast.ts";
import { moduleSource } from "./biome-modules.ts";
import { hasOwnDefine, parseDefineUnchecked } from "./define.ts";
import { stringValue } from "./options.ts";
import type { Alternative, ModuleTypings } from "./typings.ts";
import { TYPINGS } from "./typings-data.ts";

const has = (object: object, key: string): boolean =>
  Object.hasOwn(object, key);

/**
 * The N/ module a receiver expression (`record` in `record.load`) is bound to by a
 * define() callback parameter or an import. A local variable or parameter of the
 * same name shadows it, and a global resolves to nothing. Rules ask this of every member
 * a file reads, so it reads no text as long as the file, a function's included, before a
 * module's name is found.
 */
export function moduleOfReceiver(
  receiver: AnyJsAstNode,
  model: SemanticModel,
): string | undefined {
  if (receiver.kind !== "JS_IDENTIFIER_EXPRESSION") return undefined;
  const reference = receiver.children()[0];
  if (reference?.kind !== "JS_REFERENCE_IDENTIFIER") return undefined;
  const declaration = model.binding(reference)?.syntax();
  if (!declaration) return undefined;
  // One step at a time: a parameter of a callback in a long chain has as many ancestors as
  // the chain has levels.
  let around = declaration.parent;
  while (around && around.kind !== "JS_IMPORT" && !isAnyFunction(around))
    around = around.parent;
  if (around?.kind === "JS_IMPORT") {
    const source = moduleSource(around);
    return source &&
      [...source.namespace, ...source.defaultImport].some(
        (b) => b.text === declaration.text,
      )
      ? source.name
      : undefined;
  }
  // The nearest function is a `define`'s callback only right in the call's arguments.
  const list = around?.parent;
  const call = list?.parent?.parent;
  if (
    list?.kind !== "JS_CALL_ARGUMENT_LIST" ||
    call?.kind !== "JS_CALL_EXPRESSION"
  )
    return undefined;
  const def = parseDefineUnchecked(call);
  const index =
    def?.params.findIndex((p) => p?.text === declaration.text) ?? -1;
  const module = stringValue(def?.elements[index]);
  return module && !hasOwnDefine(fileRoot(call)) ? module : undefined;
}

export interface ModuleCall {
  module: string;
  fn: string;
  /** What the callee reads, on one line for messages (`record.load`). */
  callee: string;
  typings: ModuleTypings;
  alternatives: Alternative[] | 0;
}

/** The generated data for a module, if there is any. */
export function typingsOf(
  module: string | undefined,
): ModuleTypings | undefined {
  return module && has(TYPINGS, module) ? TYPINGS[module] : undefined;
}

/** A call to a function of a loaded N/ module that the type definitions describe. */
export function moduleCall(
  call: JsCallExpression,
  model: SemanticModel,
): ModuleCall | undefined {
  const callee = withoutPromise(call.callee);
  if (callee?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return undefined;
  const [object, member] = callee.children();
  if (!object || !member) return undefined;
  const module = moduleOfReceiver(object, model);
  const typings = typingsOf(module);
  if (!module || !typings || !has(typings.functions, member.text)) {
    return undefined;
  }
  return {
    alternatives: typings.functions[member.text] as Alternative[] | 0,
    callee: oneLine(callee),
    fn: member.text,
    module,
    typings,
  };
}
