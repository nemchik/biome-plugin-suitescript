// Which calls load a module with RequireJS's `require`, and the names they pass.
import type {
  AnyJsAstNode,
  JsCallExpression,
  SemanticModel,
} from "@biomejs/runtime/plugin";
import { isAnyFunction } from "./ast.ts";
import { declarationOf, declaresGlobal, initializerOf } from "./bindings.ts";
import { isDefineCall, parseFactory } from "./define.ts";
import { boundModule } from "./module-calls.ts";
import { callArguments, stringValue } from "./options.ts";
import { firstParameterOwner, isParameter } from "./parameters.ts";

/**
 * Whether `declaration` is the `require` that a `define` with no dependency list passes
 * its factory first: `define((require, exports, module) => ...)`, named or not.
 */
function isFactoryRequire(declaration: AnyJsAstNode): boolean {
  const factory = firstParameterOwner(declaration);
  const call = factory?.parent?.parent?.parent;
  if (!isDefineCall(call)) return false;
  const args = callArguments(call);
  return (
    args.length === 1 ||
    (args.length === 2 && stringValue(args[0]) !== undefined)
  );
}

/**
 * Whether `call` calls RequireJS's `require`: the global, or the one `define` provides,
 * as a `"require"` dependency under any name or as the first parameter of a factory with
 * no dependency list. A project's own function or parameter named `require` is not it.
 */
export function isModuleRequire(
  call: JsCallExpression,
  model: SemanticModel,
): boolean {
  const callee = call.callee;
  if (callee?.kind !== "JS_IDENTIFIER_EXPRESSION") return false;
  const declaration = declarationOf(callee, model);
  if (!declaration) return callee.text === "require";
  return (
    // Also when it is given another value: a rule leaves out what a `require` loads.
    boundModule(callee, model) === "require" ||
    isFactoryRequire(declaration) ||
    (callee.text === "require" && declaresGlobal(declaration))
  );
}

/**
 * The module a `require` binds `receiver` to: `const x = require("N/record")`, or a
 * parameter of a `require([...], callback)`. A `define` or import is moduleOfReceiver's.
 */
export function requiredModule(
  receiver: AnyJsAstNode,
  model: SemanticModel,
): string | undefined {
  const declaration = declarationOf(receiver, model);
  const value = initializerOf(declaration);
  if (value) {
    return value.kind === "JS_CALL_EXPRESSION" && isModuleRequire(value, model)
      ? stringValue(callArguments(value)[0])
      : undefined;
  }
  if (!declaration || !isParameter(declaration)) return undefined;
  const call = declaration.ancestors().find(isAnyFunction)?.parent
    ?.parent?.parent;
  if (call?.kind !== "JS_CALL_EXPRESSION" || !isModuleRequire(call, model)) {
    return undefined;
  }
  const [deps, callback] = callArguments(call);
  const loaded = parseFactory(call, deps, callback);
  const index =
    loaded?.params.findIndex((p) => p?.text === declaration.text) ?? -1;
  return stringValue(loaded?.elements[index]);
}
