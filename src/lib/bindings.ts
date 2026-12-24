// Follows identifiers to what they are declared as, through Biome's semantic model.
import {
  type AnyJsAstNode,
  type Binding,
  type JsBinaryExpression,
  type JsTemplateElement,
  type JsTemplateExpression,
  nodeKinds,
  type Scope,
  type SemanticModel,
} from "@biomejs/runtime/plugin";
import { calleeText } from "./ast.ts";
import { hasModuleSyntax } from "./biome-modules.ts";
import { perFile } from "./file.ts";

/** Strips parentheses around an expression. */
export function unwrap(
  node: AnyJsAstNode | undefined,
): AnyJsAstNode | undefined {
  let current = node;
  while (current?.kind === "JS_PARENTHESIZED_EXPRESSION")
    current = current.children()[0];
  return current;
}

/** The type assertions that keep a value's own: `x as T`, `x satisfies T`, `<T>x`. */
export const TYPE_ASSERTIONS = [
  "TS_AS_EXPRESSION",
  "TS_SATISFIES_EXPRESSION",
  "TS_TYPE_ASSERTION_EXPRESSION",
];

/** The value inside parentheses and type assertions (`["N/record"] as const`). */
export function bareValue(
  node: AnyJsAstNode | undefined,
): AnyJsAstNode | undefined {
  let current = unwrap(node);
  while (current && TYPE_ASSERTIONS.includes(current.kind)) {
    current = unwrap(
      current.children().find((c) => c.kind.endsWith("_EXPRESSION")),
    );
  }
  return current;
}

/** The local binding an identifier expression (`x`) refers to. */
export function bindingOf(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
): Binding | undefined {
  const expression = unwrap(node);
  if (expression?.kind !== "JS_IDENTIFIER_EXPRESSION") return undefined;
  const reference = expression.children()[0];
  return reference?.kind === "JS_REFERENCE_IDENTIFIER"
    ? model.binding(reference)
    : undefined;
}

/** The identifier binding an identifier expression (`x`) refers to, if it is local. */
export const declarationOf = (
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
): AnyJsAstNode | undefined => bindingOf(node, model)?.syntax();

/** The initializer of a variable binding (`let x = <init>`), else undefined. */
export function initializerOf(
  binding: AnyJsAstNode | undefined,
): AnyJsAstNode | undefined {
  const declarator = binding?.parent;
  if (declarator?.kind !== "JS_VARIABLE_DECLARATOR") return undefined;
  const initializer = declarator
    .children()
    .find((c) => c.kind === "JS_INITIALIZER_CLAUSE");
  return unwrap(initializer?.children()[0]);
}

/**
 * The keyword a variable binding is declared with (`const`, `let`, `var`), else
 * undefined: binding -> declarator -> declarator list -> declaration.
 */
export function declarationKind(
  binding: AnyJsAstNode | undefined,
): string | undefined {
  if (binding?.parent?.kind !== "JS_VARIABLE_DECLARATOR") return undefined;
  const declaration = binding.parent.parent?.parent;
  return declaration?.text.trimStart().match(/^(const|let|var)\b/)?.[1];
}

/** The initializer of a `const` binding (`const x = <init>`), else undefined. */
export function constInitializer(
  binding: AnyJsAstNode | undefined,
): AnyJsAstNode | undefined {
  if (declarationKind(binding) !== "const") return undefined;
  return initializerOf(binding);
}

/** Whether `name` is the parameter of a `catch` clause around `node`. */
export function isCaughtValue(node: AnyJsAstNode, name: string): boolean {
  return node.ancestors().some((ancestor) => {
    if (ancestor.kind !== "JS_CATCH_CLAUSE") return false;
    const binding = ancestor.declaration?.binding;
    return (
      binding?.kind === "JS_IDENTIFIER_BINDING" && binding.text.trim() === name
    );
  });
}

/** Node wrappers are not unique, so two nodes on one parent chain are compared by kind and text. */
export const sameKindAndText = (
  a: AnyJsAstNode | undefined,
  b: AnyJsAstNode | undefined,
): boolean => !!a && !!b && a.kind === b.kind && a.text === b.text;

/**
 * Whether `value` is `part` of the node around it and not one of its `others`. Two parts
 * with the same text can't be told apart (sameKindAndText), so then it is not.
 */
export const isOnlyPart = (
  value: AnyJsAstNode,
  part: AnyJsAstNode | undefined,
  ...others: (AnyJsAstNode | undefined)[]
): boolean =>
  sameKindAndText(value, part) &&
  !others.some((other) => sameKindAndText(value, other));

/**
 * Whether `user`, the node around `value`, only tests it, so what `user` gives holds none of
 * it: a unary operator (`!`, `typeof`), the condition of a `?:`, or the left of an `&&`,
 * which gives that value only when it is falsy. The left of a `||` or a `??` is given whole.
 */
export function isTestedBy(value: AnyJsAstNode, user: AnyJsAstNode): boolean {
  switch (user.kind) {
    case "JS_UNARY_EXPRESSION":
      return true;
    case "JS_CONDITIONAL_EXPRESSION":
      return isOnlyPart(value, user.test, user.consequent, user.alternate);
    case "JS_LOGICAL_EXPRESSION":
      return (
        user.operatorToken === "&&" && isOnlyPart(value, user.left, user.right)
      );
    default:
      return false;
  }
}

/**
 * What an expression is, following identifiers bound by `const` to their
 * initializer (a few steps deep). Anything else is returned unchanged. `strip` takes off
 * what stands around a value, parentheses by default, and `follow` says which bindings are
 * followed, all by default.
 */
export function resolveConst(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
  {
    follow = () => true,
    strip = unwrap,
  }: { follow?: (binding: Binding) => boolean; strip?: typeof unwrap } = {},
): AnyJsAstNode | undefined {
  let current = strip(node);
  for (let step = 0; step < 5; step++) {
    const binding = bindingOf(current, model);
    const init = constInitializer(binding?.syntax());
    if (!binding || !init || !follow(binding)) return current;
    current = strip(init);
  }
  return current;
}

/**
 * Whether `expression` is a call whose callee matches `callee`, or a variable declared
 * with such a call as its initializer and never assigned again (so its value is that call's).
 */
export function isCallOrBoundCall(
  expression: AnyJsAstNode | undefined,
  callee: RegExp,
  model: SemanticModel,
): boolean {
  const node = unwrap(expression);
  if (!node) return false;
  if (node.kind === "JS_CALL_EXPRESSION") return callee.test(calleeText(node));
  if (node.kind !== "JS_IDENTIFIER_EXPRESSION") return false;
  const initializer = boundInitializer(node, model);
  return (
    initializer?.kind === "JS_CALL_EXPRESSION" &&
    callee.test(calleeText(initializer))
  );
}

/** The initializer of the variable an identifier expression reads, if it is never reassigned. */
function boundInitializer(
  identifier: AnyJsAstNode,
  model: SemanticModel,
): AnyJsAstNode | undefined {
  const reference = identifier.children()[0];
  if (reference?.kind !== "JS_REFERENCE_IDENTIFIER") return undefined;
  const binding = model.binding(reference);
  if (!binding || binding.allWrites().length > 0) return undefined;
  return initializerOf(binding.syntax());
}

/**
 * The initializer of the `const`, `let` or `var` an identifier expression reads, when it
 * is the only value the variable is ever given. Undefined when anything else can write it:
 * an assignment of any kind, another declaration of the name (each is a binding of its own
 * in Biome's model, which counts no write for it), a parameter a `var` shares its name
 * with, or the loop in `for (var x = "a" in y)`.
 */
export function onlyValueOf(
  identifier: AnyJsAstNode,
  model: SemanticModel,
): AnyJsAstNode | undefined {
  const reference = identifier.children()[0];
  if (reference?.kind !== "JS_REFERENCE_IDENTIFIER") return undefined;
  const binding = model.binding(reference);
  if (!binding || !isGivenOnce(binding, model)) return undefined;
  const declaration = binding.syntax();
  if (declaration.parent?.parent?.kind !== "JS_VARIABLE_DECLARATOR_LIST")
    return undefined;
  return initializerOf(declaration);
}

/** Whether a variable, also a destructured one, is declared with `const` or `let`. */
function isConstOrLet(binding: AnyJsAstNode): boolean {
  let whole = binding;
  while (whole.parent?.kind.includes("_BINDING_PATTERN")) whole = whole.parent;
  const declaration = whole.parent?.parent?.parent;
  return (
    declaration?.kind === "JS_VARIABLE_DECLARATION" &&
    (declaration.kindToken === "const" || declaration.kindToken === "let")
  );
}

const DECLARED_NAMES = nodeKinds(
  "JS_IDENTIFIER_BINDING",
  "TS_IDENTIFIER_BINDING",
  "TS_LITERAL_ENUM_MEMBER_NAME",
  "TS_TYPE_PARAMETER_NAME",
);

/** The names the file around a node declares more than once, in whatever scopes. */
const repeatedNames = perFile((root) => {
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const { text } of root.descendants(DECLARED_NAMES)) {
    if (seen.has(text)) repeated.add(text);
    seen.add(text);
  }
  return repeated;
});

/** Whether nothing but its own declaration gives a variable a value: `onlyValueOf` says what can. */
export const isGivenOnce = (binding: Binding, model: SemanticModel): boolean =>
  binding.allWrites().length === 0 && isDeclaredOnce(binding, model);

const scopeOf = (binding: Binding, model: SemanticModel): Scope =>
  model.scopeHoistedTo(binding.syntax()) ?? binding.scope();

/** Every declaration of a variable's name in its scope, itself included: `var x` twice is two bindings. */
export const redeclarations = (
  binding: Binding,
  model: SemanticModel,
): Binding[] =>
  scopeOf(binding, model)
    .bindings()
    .filter((b) => b.syntax().text === binding.syntax().text);

/**
 * What the scope around a `var` has under the same name: the parameter it redeclares, since a
 * function's parameters are in the scope around its body's.
 */
export function sameNameAround(
  binding: Binding,
  model: SemanticModel,
): Binding | undefined {
  const declaration = binding.syntax();
  return declarationKind(declaration) === "var"
    ? scopeOf(binding, model).parent()?.getBinding(declaration.text)
    : undefined;
}

/** Whether no other declaration in its scope, a parameter included, has a variable's name. */
export function isDeclaredOnce(
  binding: Binding,
  model: SemanticModel,
): boolean {
  const declaration = binding.syntax();
  // Nothing can declare it again, so the scope, which can be long, is not searched.
  if (isConstOrLet(declaration)) return true;
  if (!repeatedNames(declaration).has(declaration.text)) return true;
  return (
    redeclarations(binding, model).length === 1 &&
    !sameNameAround(binding, model)
  );
}

/** The initializer of the `const` an identifier expression reads. */
const constValueOf = (
  identifier: AnyJsAstNode,
  model: SemanticModel,
): AnyJsAstNode | undefined =>
  constInitializer(declarationOf(identifier, model));

/**
 * Whether an expression is a string fixed in the source: a literal, a template
 * literal, a parenthesised or `+` concatenation, or a same-file `const` initialised
 * that way, where each `${}` and each operand is itself fixed. Nothing in it can
 * change at run time, so it cannot carry caller input. `follow` says which variables
 * are followed, and to what: `const` alone by default. Each `+`, `${}` and variable is one
 * step, and an expression more than `maxDepth` steps deep is not fixed.
 */
export function isConstString(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
  options: { follow?: typeof constValueOf; maxDepth?: number } = {},
  depth = 0,
): boolean {
  const { follow = constValueOf, maxDepth = 5 } = options;
  const expression = unwrap(node);
  if (!expression || depth > maxDepth) return false;
  switch (expression.kind) {
    case "JS_STRING_LITERAL_EXPRESSION":
      return true;
    case "JS_TEMPLATE_EXPRESSION": {
      const template = expression as JsTemplateExpression;
      if (template.tag) return false; // a tagged template runs a function
      return template.elements.every(
        (element) =>
          element.kind !== "JS_TEMPLATE_ELEMENT" ||
          isConstString(
            (element as JsTemplateElement).expression,
            model,
            options,
            depth + 1,
          ),
      );
    }
    case "JS_BINARY_EXPRESSION": {
      const binary = expression as JsBinaryExpression;
      return (
        binary.operatorToken === "+" &&
        isConstString(binary.left, model, options, depth + 1) &&
        isConstString(binary.right, model, options, depth + 1)
      );
    }
    case "JS_IDENTIFIER_EXPRESSION":
      return isConstString(
        follow(expression, model),
        model,
        options,
        depth + 1,
      );
    default:
      return false;
  }
}

/**
 * Whether a declaration of a global (`define`, `require`, `log`) names that global rather
 * than a local one:
 * an ambient TypeScript declaration (`declare function define`, `declare var define`,
 * `declare global { ... }`), or a file-level `var define;` with no initializer, which
 * leaves an existing global unchanged when the file runs as a script. A `var define;`
 * inside a function, or in an ES module (hasModuleSyntax), is local (`undefined`), so it
 * shadows the global.
 */
export function declaresGlobal(binding: AnyJsAstNode): boolean {
  const up = [...binding.ancestors()];
  if (up.some((a) => a.kind.startsWith("TS_DECLARE"))) return true;
  const [declarator, , declaration, statement, list, root] = up;
  return (
    declarator?.kind === "JS_VARIABLE_DECLARATOR" &&
    !declarator.children().some((c) => c.kind === "JS_INITIALIZER_CLAUSE") &&
    /^var\b/.test(declaration?.text.trimStart() ?? "") &&
    statement?.kind === "JS_VARIABLE_STATEMENT" &&
    (list?.kind === "JS_MODULE_ITEM_LIST" ||
      list?.kind === "JS_STATEMENT_LIST") &&
    up.length === 6 &&
    !!root &&
    !hasModuleSyntax(root)
  );
}
