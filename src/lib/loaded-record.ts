// What a script does with a record it loads: the methods it calls on the record
// returned by `record.load(...)`, for the rules that point to a cheaper API.
import type {
  AnyJsAstNode,
  JsCallExpression,
  SemanticModel,
} from "@biomejs/runtime/plugin";
import { moduleCall } from "./module-calls.ts";

/** The method name when `object` is the receiver of a method call (`object.name(...)`). */
function calledMethod(object: AnyJsAstNode): string | undefined {
  const member = object.parent;
  if (member?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return undefined;
  if (member.object?.text !== object.text) return undefined;
  const call = member.parent;
  if (call?.kind !== "JS_CALL_EXPRESSION") return undefined;
  if (call.callee?.text !== member.text) return undefined;
  return member.member?.text;
}

/**
 * The methods called on the record a synchronous `record.load(...)` returns, when
 * that is all the code does with it: the call is chained (`record.load(...).getValue(...)`)
 * or assigned to a variable that is never reassigned and only used as a method receiver.
 * Undefined when the record goes anywhere else (returned, passed, stored, read as a
 * property), when it is never used, or when the call is not N/record's `load`.
 */
export function loadedRecordMethods(
  call: JsCallExpression,
  model: SemanticModel,
): string[] | undefined {
  const resolved = moduleCall(call, model);
  if (resolved?.module !== "N/record" || resolved.fn !== "load") {
    return undefined;
  }
  if (call.callee?.text.endsWith(".promise")) return undefined;

  const chained = calledMethod(call);
  if (chained) return [chained];

  const clause = call.parent;
  const declarator = clause?.parent;
  if (
    clause?.kind !== "JS_INITIALIZER_CLAUSE" ||
    declarator?.kind !== "JS_VARIABLE_DECLARATOR"
  ) {
    return undefined;
  }
  const id = declarator.id;
  if (id?.kind !== "JS_IDENTIFIER_BINDING") return undefined;
  const binding = model.asBinding(id);
  if (!binding || binding.allWrites().length > 0) return undefined;
  const references = binding.allReferences();
  if (references.length === 0) return undefined;

  const methods: string[] = [];
  for (const reference of references) {
    const expression = reference.syntax().parent;
    if (expression?.kind !== "JS_IDENTIFIER_EXPRESSION") return undefined;
    const method = calledMethod(expression);
    if (!method) return undefined;
    methods.push(method);
  }
  return methods;
}
