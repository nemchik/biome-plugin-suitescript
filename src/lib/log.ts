import type {
  AnyJsAstNode,
  JsCallExpression,
  SemanticModel,
} from "@biomejs/runtime/plugin";
import { dependencies } from "./biome-modules.ts";
import { mayBeAnyModule } from "./define.ts";
import { perFile, perNode } from "./file.ts";
import { boundModule, moduleOfReceiver } from "./module-calls.ts";
import { callArguments } from "./options.ts";
import { requiredModule } from "./require-calls.ts";
import { rootItems } from "./tags.ts";

const LOG_MEMBERS = ["debug", "audit", "error", "emergency"];

/** The name `node`, a define() call or an import, binds N/log to. */
const logNameIn = (node: AnyJsAstNode): string | undefined =>
  dependencies(node).find((d) => d.name === "N/log" && d.param)?.param?.text;

/** The name a file's imports bind N/log to. */
const importedLogName = perFile((root) =>
  root.kind === "JS_MODULE"
    ? rootItems(root)
        .map(logNameIn)
        .find((name) => name)
    : undefined,
);

/** Name the N/log module is bound to (define() or import), else undefined. */
function logIdentifier(call: JsCallExpression): string | undefined {
  for (const ancestor of call.ancestors()) {
    const name = logNameIn(ancestor);
    if (name) return name;
  }
  return importedLogName(call);
}

export interface LogCall {
  prop: string;
  args: readonly AnyJsAstNode[];
  firstArg: AnyJsAstNode;
}

/**
 * Matches `log.<debug|audit|error|emergency>(...)` calls that pass arguments, on
 * the N/log binding or, when N/log is not loaded, on the global `log`. A local
 * binding named `log` (a library logger) is not the global, so it is skipped.
 */
function computeLogCall(
  call: JsCallExpression,
  model: SemanticModel,
): LogCall | undefined {
  const callee = call.callee;
  if (callee?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return undefined;
  const [object, member] = callee.children();
  if (!object || !member || !LOG_MEMBERS.includes(member.text))
    return undefined;
  const bound = logIdentifier(call);
  if (bound) {
    if (object.text !== bound) return undefined;
    // Another declaration of that name is N/log only when it is loaded again.
    const module =
      moduleOfReceiver(object, model) ?? requiredModule(object, model);
    if (module !== "N/log") return undefined;
  } else {
    if (object.text !== "log") return undefined;
    const reference = object.children()[0];
    if (
      reference?.kind === "JS_REFERENCE_IDENTIFIER" &&
      model.binding(reference)
    )
      return undefined;
  }
  const args = callArguments(call);
  const firstArg = args[0];
  if (!firstArg) return undefined;
  return { args, firstArg, prop: member.text };
}
export const logCall = perNode(computeLogCall);

/**
 * Whether `call` is a `log` call (logCall), or may be one: on a name that may hold any module
 * (mayBeAnyModule), or on a parameter for N/log that may hold another value by then.
 */
export function mayLog(call: JsCallExpression, model: SemanticModel): boolean {
  if (logCall(call, model)) return true;
  const { callee } = call;
  return (
    callee?.kind === "JS_STATIC_MEMBER_EXPRESSION" &&
    LOG_MEMBERS.includes(callee.member?.text ?? "") &&
    (mayBeAnyModule(callee.object, model) ||
      (!!callee.object && boundModule(callee.object, model) === "N/log"))
  );
}
