// The names `crypto`, `log` and `util` read without a binding, where the code means the
// `N/` module: what noMissingModules reports.
import type {
  AnyJsAstNode,
  JsReferenceIdentifier,
  SemanticModel,
} from "@biomejs/runtime/plugin";
import { classify } from "./classify.ts";
import { typingsOf } from "./module-calls.ts";
import { propertyKeyName, stringValue } from "./options.ts";

/** The modules whose usual name is also a global somewhere, by that name. */
const GLOBAL_MODULES = {
  crypto: "N/crypto",
  log: "N/log",
  util: "N/util",
} as const;

export type GlobalModule = (typeof GLOBAL_MODULES)[keyof typeof GLOBAL_MODULES];

// What can stand between a name and the member read from it without changing the value.
const VALUE_WRAPPERS = new Set([
  "JS_IDENTIFIER_EXPRESSION",
  "JS_PARENTHESIZED_EXPRESSION",
  "TS_AS_EXPRESSION",
  "TS_NON_NULL_ASSERTION_EXPRESSION",
  "TS_SATISFIES_EXPRESSION",
  "TS_TYPE_ASSERTION_EXPRESSION",
]);

/** The outermost wrapper around `node`, or `node` itself. */
function outermost(node: AnyJsAstNode): AnyJsAstNode {
  let current = node;
  while (current.parent && VALUE_WRAPPERS.has(current.parent.kind))
    current = current.parent;
  return current;
}

/** The names an object pattern takes; undefined for one that can't be read (`[key]`, `...rest`). */
const patternNames = (pattern: AnyJsAstNode): (string | undefined)[] =>
  (pattern.children()[0]?.children() ?? []).map((property) => {
    if (property.kind.endsWith("_REST")) return undefined;
    if (!property.kind.endsWith("_SHORTHAND_PROPERTY"))
      return propertyKeyName(property);
    return property.children()[0]?.text;
  });

/**
 * The members read from the object a reference names: `log.debug`, `log["debug"]`, or
 * every name in `const { debug } = log`. Undefined stands for a member whose name can't
 * be read. Empty when no member is read, or only for `typeof`, which works on a name or
 * a member that does not exist.
 */
function membersRead(reference: AnyJsAstNode): (string | undefined)[] {
  const object = outermost(reference);
  const parent = object.parent;
  switch (parent?.kind) {
    case "JS_STATIC_MEMBER_EXPRESSION":
    case "JS_COMPUTED_MEMBER_EXPRESSION": {
      if (parent.object?.text !== object.text) return []; // the key: `values[log]`
      const use = outermost(parent).parent;
      if (use?.kind === "JS_UNARY_EXPRESSION" && use.operatorToken === "typeof")
        return [];
      return [
        parent.kind === "JS_STATIC_MEMBER_EXPRESSION"
          ? parent.member?.text
          : stringValue(parent.member),
      ];
    }
    case "JS_INITIALIZER_CLAUSE": {
      // `const { debug } = log`, and the default of a parameter or of a nested pattern.
      const pattern = parent.parent
        ?.children()
        .find((c) => c.kind === "JS_OBJECT_BINDING_PATTERN");
      return pattern ? patternNames(pattern) : [];
    }
    case "JS_ASSIGNMENT_EXPRESSION":
      return parent.left?.kind === "JS_OBJECT_ASSIGNMENT_PATTERN"
        ? patternNames(parent.left)
        : [];
    default:
      return [];
  }
}

/**
 * The module the code means when it reads a member of `crypto`, `log` or `util` with no
 * binding of that name in scope. Undefined for any other reference, for code that is not
 * SuiteScript (outside every SuiteScript module of a file that declares no script type),
 * and for a `crypto` member N/crypto does not have, such as the browser's
 * `crypto.randomUUID`: the type definitions list N/crypto's members, and none is also one
 * of Web Crypto's.
 */
export function moduleOfGlobal(
  reference: JsReferenceIdentifier,
  model: SemanticModel,
): GlobalModule | undefined {
  const name = reference.text;
  if (!Object.hasOwn(GLOBAL_MODULES, name) || model.binding(reference))
    return undefined;
  const module = GLOBAL_MODULES[name as keyof typeof GLOBAL_MODULES];
  const members = membersRead(reference);
  if (members.length === 0) return undefined;
  if (module === "N/crypto") {
    const exported = typingsOf(module)?.exports ?? [];
    if (!members.some((m) => m !== undefined && exported.includes(m)))
      return undefined;
  }
  const { declaredType, inSuiteScriptModule } = classify(reference);
  return declaredType || inSuiteScriptModule ? module : undefined;
}
