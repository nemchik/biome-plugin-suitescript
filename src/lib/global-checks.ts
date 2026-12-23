// Whether a server never reaches code, because it runs only after a check that a global
// the server lacks exists: `typeof X !== "undefined"`,
// `X && ...`, `globalThis.X ? ... : ...`, an early return, a UMD wrapper.
import type {
  AnyJsAstNode,
  JsReferenceIdentifier,
  SemanticModel,
} from "@biomejs/runtime/plugin";
import { descendants, functionName } from "./ast.ts";
import {
  declarationOf,
  resolveConst,
  sameKindAndText,
  unwrap,
} from "./bindings.ts";
import { stringValue } from "./options.ts";

/** The global object's names. A name that exists as its property exists as a global. */
const GLOBAL_OBJECT_NAMES = new Set(["global", "globalThis", "self", "window"]);

// What a UMD wrapper checks for that a server script has. `globalThis`: verified
// (docs/verification/results/server-globals.md). `define` is how NetSuite loads a module,
// and `define.amd` is truthy, so a UMD wrapper takes its AMD branch: verified in a RESTlet
// and a library it loads (docs/verification/results/umd-define-amd.md).
const SERVER_HAS = new Set(["define", "globalThis"]);

// CommonJS gives a file both or neither, and some wrappers check one and use the other.
const COMMONJS = new Set(["exports", "module"]);

/** Whether a check for the global `checked` is also one for `name`. */
const answersFor = (checked: string, name: string): boolean =>
  checked === name || (COMMONJS.has(checked) && COMMONJS.has(name));

/** A name read as a global. */
interface GlobalRead {
  name: string;
  /** Whether the file declares the name, or the object it is read from (`self.X`). */
  declared: boolean;
}

/** The global an expression reads: `X`, or `X` in `globalThis.X`. */
function globalRead(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
): GlobalRead | undefined {
  const expression = unwrap(node);
  if (expression?.kind === "JS_IDENTIFIER_EXPRESSION")
    return {
      declared: !!declarationOf(expression, model),
      name: expression.text,
    };
  if (
    expression?.kind === "JS_STATIC_MEMBER_EXPRESSION" &&
    GLOBAL_OBJECT_NAMES.has(expression.object?.text ?? "")
  ) {
    const name = expression.member?.text;
    return name
      ? { declared: !!declarationOf(expression.object, model), name }
      : undefined;
  }
  return undefined;
}

/** The global whose type an expression asks for: `X` in `typeof X`. */
function typeofRead(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
): GlobalRead | undefined {
  const expression = unwrap(node);
  return expression?.kind === "JS_UNARY_EXPRESSION" &&
    expression.operatorToken === "typeof"
    ? globalRead(expression.argument, model)
    : undefined;
}

/** The global a single condition checks, and the outcome that means it exists. */
function existenceCheck(
  test: AnyJsAstNode,
  model: SemanticModel,
): (GlobalRead & { existsWhen: boolean }) | undefined {
  if (test.kind === "JS_BINARY_EXPRESSION") {
    const onLeft = typeofRead(test.left, model);
    const read = onLeft ?? typeofRead(test.right, model);
    const type = stringValue(unwrap(onLeft ? test.right : test.left));
    if (!read || type === undefined) return undefined;
    switch (test.operatorToken) {
      case "===":
      case "==":
        return { ...read, existsWhen: type !== "undefined" };
      case "!==":
      case "!=":
        return { ...read, existsWhen: type === "undefined" };
      // Minifiers write `typeof X < "u"`: only "undefined" sorts after "u".
      case "<":
      case ">":
        return type === "u"
          ? { ...read, existsWhen: (test.operatorToken === "<") === !!onLeft }
          : undefined;
      default:
        return undefined;
    }
  }
  if (test.kind === "JS_IN_EXPRESSION") {
    const name = stringValue(test.property);
    return name && GLOBAL_OBJECT_NAMES.has(test.object?.text ?? "")
      ? {
          declared: !!declarationOf(test.object, model),
          existsWhen: true,
          name,
        }
      : undefined;
  }
  const read =
    test.text === "define.amd"
      ? { declared: false, name: "define" }
      : globalRead(test, model);
  return read && { ...read, existsWhen: true };
}

/** The global a use reads, and whether a server lacks a given global. */
interface Missing {
  name: string;
  isMissing: (name: string) => boolean;
}

/**
 * Whether `test` cannot come out as `outcome` on a server, which lacks the globals
 * `missing` says and has `globalThis` and `define`. A `const` that holds the check is
 * followed. A name the file declares is its own, so checking it says nothing about the
 * server; the exception is a check for the very name used, `self.X` before `X`.
 */
function isImpossible(
  test: AnyJsAstNode | undefined,
  outcome: boolean,
  missing: Missing,
  model: SemanticModel,
  depth = 0,
): boolean {
  const node = resolveConst(test, model);
  if (!node || depth > 10) return false; // `const a = !b, b = !a` has no end
  const impossible = (part: AnyJsAstNode | undefined, partOutcome: boolean) =>
    isImpossible(part, partOutcome, missing, model, depth + 1);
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
  const check = existenceCheck(node, model);
  if (!check) return false;
  if (
    answersFor(check.name, missing.name) ||
    (!check.declared && missing.isMissing(check.name))
  )
    return check.existsWhen === outcome;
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
 * Whether `node`, which stands after `statements`, is a function declaration that they
 * refer to, directly or through another one after them (`rest`). It is hoisted, so
 * `if (typeof window === "undefined") return onServer();` runs `onServer`, and so does a
 * call before the exit.
 */
function isReferredTo(
  node: AnyJsAstNode,
  statements: readonly AnyJsAstNode[],
  rest: readonly AnyJsAstNode[],
): boolean {
  if (node.kind !== "JS_FUNCTION_DECLARATION") return false;
  const name = functionName(node);
  const refers = (statement: AnyJsAstNode) =>
    [...descendants(statement)].some(
      (d) => d.kind === "JS_REFERENCE_IDENTIFIER" && d.text === name,
    );
  if (statements.some(refers)) return true;
  const others = rest.filter((other) => !sameKindAndText(other, node));
  return others.some(
    (other) => refers(other) && isReferredTo(other, statements, others),
  );
}

/**
 * Whether a reference to a global a server lacks is only asked for its type
 * (`typeof X`), or stands where a server never gets: behind a check that this or any
 * other global a server lacks (`isMissing`) exists. That is a branch of an `if` or `?:`,
 * the right side of `&&` or `||`, or what follows an early exit. The name in the check
 * itself is a use unless it is behind `typeof`: `if (X)` throws, so it is the one finding
 * and the code behind it, which the throw also keeps a server from, has none.
 */
export function isCheckedGlobal(
  reference: JsReferenceIdentifier,
  isMissing: (name: string) => boolean,
  model: SemanticModel,
): boolean {
  const missing = { isMissing, name: reference.text };
  let child: AnyJsAstNode = reference;
  let onlyWrapped = true;
  for (const parent of reference.ancestors()) {
    const impossible = (test: AnyJsAstNode | undefined, outcome: boolean) =>
      isImpossible(test, outcome, missing, model);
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
        for (const [index, statement] of parent.children().entries()) {
          if (sameKindAndText(statement, child)) break;
          if (
            statement.kind === "JS_IF_STATEMENT" &&
            alwaysExits(statement.consequent) &&
            impossible(statement.test, false) &&
            !isReferredTo(
              child,
              parent.children().slice(0, index + 1),
              parent.children().slice(index + 1),
            )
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
