// Resolves `record.load(...)`-style calls and `record.Type.X` reads to the N/ module
// the receiver is bound to by define() or import, and looks them up in the data
// generated from the type definitions.
import {
  type AnyJsAstNode,
  type JsCallExpression,
  nodeKinds,
  type Reference,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import { isAnyFunction, oneLine, withoutPromise } from "./ast.ts";
import { bareValue, bindingOf } from "./bindings.ts";
import { moduleSource } from "./biome-modules.ts";
import { hasOwnDefine, parseDefineUnchecked } from "./define.ts";
import { perFile, perNode } from "./file.ts";
import { stringValue } from "./options.ts";
import { isParameter } from "./parameters.ts";
import type { Alternative, ModuleTypings } from "./typings.ts";
import { TYPINGS } from "./typings-data.ts";

const has = (object: object, key: string): boolean =>
  Object.hasOwn(object, key);

const ASSIGNED = nodeKinds("JS_IDENTIFIER_ASSIGNMENT");

/** How often the file around a node assigns to each name, in whatever scopes. */
const timesAssigned = perFile((root) => {
  const times = new Map<string, number>();
  for (const { text } of root.descendants(ASSIGNED))
    times.set(text, (times.get(text) ?? 0) + 1);
  return times;
});

/**
 * How many assignments to one name are told apart: Biome takes longer for each, at each call. A
 * parameter with the name of more is taken to hold another value.
 */
const MAX_WRITES = 100;

/**
 * Whether a write to a variable that holds a module leaves it there: `record ||= {}`, or
 * `record = record || {}`.
 */
function keepsModule(write: Reference): boolean {
  const target = write.syntax();
  const assignment = target.parent;
  if (assignment?.kind !== "JS_ASSIGNMENT_EXPRESSION") return false;
  const { operatorToken, right } = assignment;
  if (operatorToken === "||=" || operatorToken === "??=") return true;
  if (operatorToken !== "=") return false;
  let value = bareValue(right);
  while (
    value?.kind === "JS_LOGICAL_EXPRESSION" &&
    value.operatorToken !== "&&"
  )
    value = bareValue(value.left);
  return (
    value?.kind === "JS_IDENTIFIER_EXPRESSION" && value.text === target.text
  );
}

/** Whether `receiver` is in the value its own name is given: `record` in `record = record.load()`. */
function isInOwnValue(receiver: AnyJsAstNode): boolean {
  let around = receiver.parent;
  for (; around && !isAnyFunction(around); around = around.parent) {
    if (
      around.kind === "JS_ASSIGNMENT_EXPRESSION" &&
      around.left?.kind === "JS_IDENTIFIER_ASSIGNMENT" &&
      around.left.text === receiver.text
    )
      return true;
  }
  return false;
}

/**
 * Whether the `define` parameter that `receiver` reads may hold another value than its module
 * there: the file gives it one, anywhere, since a function can run before or after any other.
 * Only the new value itself (`record = record.load()`) is sure to be read before that.
 */
function mayHoldAnother(receiver: AnyJsAstNode, model: SemanticModel): boolean {
  const times = timesAssigned(receiver).get(receiver.text) ?? 0;
  if (times === 0 || times > MAX_WRITES) return times > 0;
  const writes = bindingOf(receiver, model)?.allWrites() ?? [];
  const others = writes.filter((write) => !keepsModule(write)).length;
  return others > 1 || (others === 1 && !isInOwnValue(receiver));
}

/**
 * The N/ module a receiver expression (`record` in `record.load`) is bound to by a
 * define() callback parameter or an import. A local variable or parameter of the
 * same name shadows it, and a global resolves to nothing, as does a parameter that may hold
 * another value (mayHoldAnother).
 */
export function moduleOfReceiver(
  receiver: AnyJsAstNode,
  model: SemanticModel,
): string | undefined {
  const module = boundModule(receiver, model);
  return module && !mayHoldAnother(receiver, model) ? module : undefined;
}

/**
 * `moduleOfReceiver`, also of a parameter that may hold another value by then: for a rule that
 * leaves a module's calls out. Rules ask this of every member a file reads, so it reads no
 * text as long as the file, a function's included, before a module's name is found.
 */
export function boundModule(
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
  let nearest = declaration.parent;
  while (nearest && nearest.kind !== "JS_IMPORT" && !isAnyFunction(nearest))
    nearest = nearest.parent;
  if (nearest?.kind === "JS_IMPORT") {
    const source = moduleSource(nearest);
    return source &&
      [...source.namespace, ...source.defaultImport].some(
        (b) => b.text === declaration.text,
      )
      ? source.name
      : undefined;
  }
  // A local of the callback can have the name of one of its parameters.
  if (!isParameter(declaration)) return undefined;
  // The nearest function is a `define`'s callback only right in the call's arguments.
  const list = nearest?.parent;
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
  return module && !hasOwnDefine(call) ? module : undefined;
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

/** The name of every function in the data, of any module. */
const FUNCTION_NAMES = new Set(
  Object.values(TYPINGS).flatMap(({ functions }) => Object.keys(functions)),
);

/** A call to a function of a loaded N/ module that the type definitions describe. */
function computeModuleCall(
  call: JsCallExpression,
  model: SemanticModel,
): ModuleCall | undefined {
  const callee = withoutPromise(call.callee);
  if (callee?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return undefined;
  const [object, member] = callee.children();
  // The name first: it rules out most calls, and which module a receiver is takes longer.
  if (!object || !member || !FUNCTION_NAMES.has(member.text)) return undefined;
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
export const moduleCall = perNode(computeModuleCall);
