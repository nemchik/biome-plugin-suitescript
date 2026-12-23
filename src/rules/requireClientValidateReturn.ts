import {
  type AnyJsAstNode,
  ast,
  defineRule,
  registerDiagnostic,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import { type FunctionNode, functionName, isFunction } from "../lib/ast.ts";
import { declarationOf } from "../lib/bindings.ts";
import { classify } from "../lib/classify.ts";
import { bodyCompletion } from "../lib/completion.ts";
import { isDefineCall, parseDefine } from "../lib/define.ts";
import { mayExportEntryPoints } from "../lib/entry-points.ts";
import { functionsOutsideDefineCopies } from "../lib/module-functions.ts";
import { unquote } from "../lib/options.ts";
import { CLIENT_VALIDATORS } from "../lib/script-types.ts";

/** The name a function declaration, or the variable a function or object initialises, is declared with. */
function nameOf(value: AnyJsAstNode): AnyJsAstNode | undefined {
  const declaration =
    value.kind === "JS_FUNCTION_DECLARATION" ? value : value.parent?.parent;
  return declaration === value || declaration?.kind === "JS_VARIABLE_DECLARATOR"
    ? declaration.children().find((c) => c.kind === "JS_IDENTIFIER_BINDING")
    : undefined;
}

/** What reads a variable that nothing assigns again: `x`, the member `{ x }`, `export { x as y }`. */
function readsOf(
  binding: AnyJsAstNode | undefined,
  model: SemanticModel,
): AnyJsAstNode[] {
  const variable =
    binding?.kind === "JS_IDENTIFIER_BINDING"
      ? model.asBinding(binding)
      : undefined;
  if (!variable || variable.allWrites().length > 0) return [];
  return variable.allReads().flatMap((read) => read.syntax().parent ?? []);
}

/** Whether `call` is the `define` NetSuite runs. */
const isModule = (call: AnyJsAstNode | undefined): boolean =>
  isDefineCall(call) && classify(call).firstDefine;

/** Whether `fn` is the factory, inline or named, of the `define` NetSuite runs. */
const isFactory = (fn: AnyJsAstNode | undefined): boolean =>
  !!fn && (isModule(fn.parent?.parent?.parent) || classify(fn).namedFactory);

/** Whether `node` is the `exports` or `module.exports` that `define` provides. */
function isExports(node: AnyJsAstNode | undefined): boolean {
  if (node?.text !== "exports" && node?.text !== "module.exports") return false;
  const call = node.ancestors().find(isDefineCall);
  const def = call && parseDefine(call);
  return !!def && isModule(call) && mayExportEntryPoints(def);
}

/** Whether the module returns `value` or sets `module.exports` to it. */
function isGiven(value: AnyJsAstNode): boolean {
  const { parent } = value;
  switch (parent?.kind) {
    case "JS_PARENTHESIZED_EXPRESSION":
      return isGiven(parent);
    case "JS_ARROW_FUNCTION_EXPRESSION":
      return isFactory(parent);
    case "JS_RETURN_STATEMENT":
      return isFactory(parent.ancestors().find(isFunction));
    case "JS_ASSIGNMENT_EXPRESSION":
      return isExports(parent.left);
    default:
      return false;
  }
}

/** Whether NetSuite reads the entry points from `object`, a literal or a variable. */
function isModuleObject(
  object: AnyJsAstNode | undefined,
  model: SemanticModel,
): boolean {
  if (!object) return false;
  if (isExports(object) || isGiven(object)) return true;
  const variable =
    object.kind === "JS_IDENTIFIER_EXPRESSION"
      ? declarationOf(object, model)
      : nameOf(object);
  return readsOf(variable, model).some(isGiven);
}

/** The name `place`, a function or a read of one, gives it, and whether NetSuite reads it there. */
function entryPointAt(
  place: AnyJsAstNode,
  model: SemanticModel,
): string | undefined {
  const { parent } = place;
  let name = functionName(place);
  let object: AnyJsAstNode | undefined;
  switch (place.kind) {
    case "JS_EXPORT_NAMED_SPECIFIER":
      name = unquote(place.exportedName?.text ?? "");
      break;
    case "JS_SHORTHAND_PROPERTY_OBJECT_MEMBER":
      name = place.text;
      object = parent?.parent;
      break;
    case "JS_METHOD_OBJECT_MEMBER":
      object = parent?.parent;
      break;
    default:
      if (parent?.kind === "JS_PROPERTY_OBJECT_MEMBER")
        object = parent.parent?.parent;
      else if (parent?.kind === "JS_ASSIGNMENT_EXPRESSION")
        object = parent.left?.children()[0];
  }
  if (!name || !CLIENT_VALIDATORS.includes(name)) return undefined;
  const file = classify(place);
  if (file.side !== "client") return undefined;
  const isRead = object
    ? isModuleObject(object, model)
    : file.mayBeEntryPoint(name);
  return isRead ? name : undefined;
}

/**
 * The validator NetSuite calls `fn` as. A function with a validator's name is one unless the
 * module is known not to return it; any other is followed to where the module returns,
 * exports or sets it.
 */
function validatorName(
  fn: AnyJsAstNode,
  model: SemanticModel,
): string | undefined {
  const name = functionName(fn);
  if (name && CLIENT_VALIDATORS.includes(name)) {
    const file = classify(fn);
    if (file.side === "client" && file.mayBeEntryPoint(name)) return name;
  }
  for (const place of [fn, ...readsOf(nameOf(fn), model)]) {
    const found = entryPointAt(place, model);
    if (found) return found;
  }
  return undefined;
}

/** Reports `node` when it is a validator that is async or can end without a value. */
function check(node: FunctionNode, model: SemanticModel): void {
  const name = validatorName(node, model);
  if (!name) return;
  if (node.asyncToken) {
    registerDiagnostic(
      node,
      "error",
      name === "saveRecord"
        ? "'saveRecord' cannot be async: NetSuite does not wait for the promise and treats it as true, so the record saves whatever it resolves to."
        : `'${name}' cannot be async: NetSuite does not wait for the promise and treats it as true, so the change goes through whatever it resolves to.`,
    );
    return;
  }
  if ("starToken" in node && node.starToken) return;
  if (node.body?.kind !== "JS_FUNCTION_BODY") return;
  const { bareReturn, end, valueReturn } = bodyCompletion(node.body, model);
  if (!end && !bareReturn) return;
  registerDiagnostic(
    node,
    "error",
    valueReturn
      ? `'${name}' can end without a value: return true or false on every path.`
      : `'${name}' must return true or false.`,
  );
}

// Oracle: saveRecord and validateField return "true ... false otherwise". A validator
// is flagged, once, when a path reaches its end or a `return;` with no value
// (src/lib/completion.ts says how paths are read). Not flagged, because the rule cannot
// tell: an arrow function with an expression body, a returned call or `undefined`, a
// generator (it returns an object at once), a class's method, one set on the `exports` of
// a factory given by name (`define(["exports"], factory)`), and a function under another
// name than the entry point's that reaches the returned object, an export or the `exports`
// of `define` through a call, another object or a variable that is assigned again
// (`validatorName` follows the rest). Flagged although it never happens: a path that
// ends in a call to another file's function that always throws, and a TypeScript
// `switch` with a case for every member of a union and no `default`.
// ADR 0013: `error`, because a validator that returns no value is falsy, so the
// save or the change is silently rejected. Verified (2026.2) for saveRecord and
// validateField (docs/verification/results/client-validate-no-return.md): with no
// return statement the save was blocked and the field change held, with no message.
// A path with no value returns the same `undefined`. Unverified for validateLine,
// validateInsert and validateDelete, which Oracle documents the same way. That NetSuite
// reads a client script's entry points from `exports` and `module.exports` is unverified
// too: it is verified for server scripts
// (docs/verification/results/unrunnable-entry-scripts.md, fourth and sixth rounds).
//
// An `async saveRecord` is an `error` (ADR 0013: it silently does the wrong thing).
// Tier 2: the type definitions, `N/types.d.ts` (commit 47f9069,
// https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/N/types.d.ts#L151-L160):
// "Must be synchronous. NetSuite does not wait for a returned promise and treats it
// as true, so an async version cannot stop the action (verified for saveRecord on
// NetSuite 2026.2)." Verified by the type definitions repository on 2026.2
// (https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/verification/results/async-entry-points.md):
// "With `return false` after the awaits, the record **still saved**." The
// `validate*` entry points carry the same comment, and our client check on 2026.2
// shows they behave the same: a promise resolving to `false` from `validateField`,
// `validateLine`, `validateInsert` or `validateDelete` is not awaited and the change
// goes through (docs/verification/results/client-validate-async.md). So an async
// one is reported too, as `error`.
export const requireClientValidateReturn = defineRule({
  query: ast("JS_MODULE", "JS_SCRIPT", { semantic: true }),
  run(root, { model }) {
    for (const node of functionsOutsideDefineCopies(root)) check(node, model);
  },
});
