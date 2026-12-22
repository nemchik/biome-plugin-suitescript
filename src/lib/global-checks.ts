// Whether code runs only after a check that a global exists: `typeof X !== "undefined"`,
// `X && ...`, `globalThis.X ? ... : ...`, an early return, a UMD wrapper.
import type {
  AnyJsAstNode,
  JsReferenceIdentifier,
  SemanticModel,
} from "@biomejs/runtime/plugin";
import { resolveConst, sameKindAndText, unwrap } from "./bindings.ts";
import { stringValue } from "./options.ts";

/** The global object's names. A name that exists as its property exists as a global. */
const GLOBAL_OBJECT_NAMES = new Set(["global", "globalThis", "self", "window"]);

// What a UMD wrapper checks for that a server script has. `globalThis`: verified
// (docs/verification/results/server-globals.md). `define` is how NetSuite loads a module;
// that it has a true `define.amd`, as the AMD specification asks, is unverified.
const SERVER_HAS = new Set(["define", "globalThis"]);

// CommonJS gives a file both or neither, and some wrappers check one and use the other.
const COMMONJS = new Set(["exports", "module"]);

/** Whether a check for the global `checked` is also one for `name`. */
const answersFor = (checked: string, name: string): boolean =>
  checked === name || (COMMONJS.has(checked) && COMMONJS.has(name));

/** The global an expression reads: `X`, or `X` in `globalThis.X`. */
function globalRead(node: AnyJsAstNode | undefined): string | undefined {
  const expression = unwrap(node);
  if (expression?.kind === "JS_IDENTIFIER_EXPRESSION") return expression.text;
  if (
    expression?.kind === "JS_STATIC_MEMBER_EXPRESSION" &&
    GLOBAL_OBJECT_NAMES.has(expression.object?.text ?? "")
  )
    return expression.member?.text;
  return undefined;
}

/** The global whose type an expression asks for: `X` in `typeof X`. */
function typeofRead(node: AnyJsAstNode | undefined): string | undefined {
  const expression = unwrap(node);
  return expression?.kind === "JS_UNARY_EXPRESSION" &&
    expression.operatorToken === "typeof"
    ? globalRead(expression.argument)
    : undefined;
}

/** The global a single condition checks, and the outcome that means it exists. */
function existenceCheck(
  test: AnyJsAstNode,
): { name: string; existsWhen: boolean } | undefined {
  if (test.kind === "JS_BINARY_EXPRESSION") {
    const onLeft = typeofRead(test.left);
    const name = onLeft ?? typeofRead(test.right);
    const type = stringValue(unwrap(onLeft ? test.right : test.left));
    if (!name || type === undefined) return undefined;
    switch (test.operatorToken) {
      case "===":
      case "==":
        return { existsWhen: type !== "undefined", name };
      case "!==":
      case "!=":
        return { existsWhen: type === "undefined", name };
      // Minifiers write `typeof X < "u"`: only "undefined" sorts after "u".
      case "<":
      case ">":
        return type === "u"
          ? { existsWhen: (test.operatorToken === "<") === !!onLeft, name }
          : undefined;
      default:
        return undefined;
    }
  }
  if (test.kind === "JS_IN_EXPRESSION") {
    const name = stringValue(test.property);
    return name && GLOBAL_OBJECT_NAMES.has(test.object?.text ?? "")
      ? { existsWhen: true, name }
      : undefined;
  }
  const name = test.text === "define.amd" ? "define" : globalRead(test);
  return name ? { existsWhen: true, name } : undefined;
}

/**
 * Whether `test` cannot come out as `outcome` on a server, which lacks the global `name`
 * and has `globalThis` and `define`. A `const` that holds the check is followed.
 */
function isImpossible(
  test: AnyJsAstNode | undefined,
  outcome: boolean,
  name: string,
  model: SemanticModel,
  depth = 0,
): boolean {
  const node = resolveConst(test, model);
  if (!node || depth > 10) return false; // `const a = !b, b = !a` has no end
  const impossible = (part: AnyJsAstNode | undefined, partOutcome: boolean) =>
    isImpossible(part, partOutcome, name, model, depth + 1);
  if (node.kind === "JS_UNARY_EXPRESSION" && node.operatorToken === "!")
    return impossible(node.argument, !outcome);
  if (node.kind === "JS_LOGICAL_EXPRESSION") {
    if (node.operatorToken === "??") return false;
    // `a && b` is true only when both are, and false when either is; `||` mirrors it.
    const needsBoth = (node.operatorToken === "&&") === outcome;
    const left = impossible(node.left, outcome);
    return needsBoth
      ? left || impossible(node.right, outcome)
      : left && impossible(node.right, outcome);
  }
  const check = existenceCheck(node);
  if (!check) return false;
  if (answersFor(check.name, name)) return check.existsWhen === outcome;
  return SERVER_HAS.has(check.name) && check.existsWhen !== outcome;
}

/** Whether a statement always leaves the statements after it unrun. */
function alwaysExits(statement: AnyJsAstNode | undefined): boolean {
  switch (statement?.kind) {
    case "JS_RETURN_STATEMENT":
    case "JS_THROW_STATEMENT":
    case "JS_BREAK_STATEMENT":
    case "JS_CONTINUE_STATEMENT":
      return true;
    case "JS_BLOCK_STATEMENT":
      return alwaysExits([...statement.statements].at(-1));
    default:
      return false;
  }
}

/**
 * Whether a reference to a global a server lacks is only asked for its type
 * (`typeof X`), or stands where code gets only after a check that the global exists: a
 * branch of an `if` or `?:`, the right side of `&&` or `||`, or after an early exit. The
 * name in the check itself is a use unless it is behind `typeof`: `if (X)` throws.
 */
export function isCheckedGlobal(
  reference: JsReferenceIdentifier,
  model: SemanticModel,
): boolean {
  const name = reference.text;
  let child: AnyJsAstNode = reference;
  let onlyWrapped = true;
  for (const parent of reference.ancestors()) {
    const impossible = (test: AnyJsAstNode | undefined, outcome: boolean) =>
      isImpossible(test, outcome, name, model);
    switch (parent.kind) {
      case "JS_IDENTIFIER_EXPRESSION":
      case "JS_PARENTHESIZED_EXPRESSION":
        child = parent;
        continue;
      case "JS_UNARY_EXPRESSION":
        if (onlyWrapped && parent.operatorToken === "typeof") return true;
        break;
      case "JS_IF_STATEMENT":
        if (
          !sameKindAndText(child, parent.test) &&
          impossible(parent.test, child.kind !== "JS_ELSE_CLAUSE")
        )
          return true;
        break;
      case "JS_CONDITIONAL_EXPRESSION":
        if (
          !sameKindAndText(child, parent.test) &&
          impossible(parent.test, sameKindAndText(child, parent.consequent))
        )
          return true;
        break;
      case "JS_LOGICAL_EXPRESSION":
        if (
          !sameKindAndText(child, parent.left) &&
          parent.operatorToken !== "??" &&
          impossible(parent.left, parent.operatorToken === "&&")
        )
          return true;
        break;
      case "JS_STATEMENT_LIST":
      case "JS_MODULE_ITEM_LIST":
        for (const statement of parent.children()) {
          if (sameKindAndText(statement, child)) break;
          if (
            statement.kind === "JS_IF_STATEMENT" &&
            alwaysExits(statement.consequent) &&
            impossible(statement.test, false)
          )
            return true;
        }
        break;
    }
    onlyWrapped = false;
    child = parent;
  }
  return false;
}
