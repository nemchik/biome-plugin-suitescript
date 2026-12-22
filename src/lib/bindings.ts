// Follows identifiers to what they are declared as, through Biome's semantic model.
import type {
  AnyJsAstNode,
  JsBinaryExpression,
  JsTemplateElement,
  JsTemplateExpression,
  SemanticModel,
} from "@biomejs/runtime/plugin";

/** Strips parentheses around an expression. */
export function unwrap(
  node: AnyJsAstNode | undefined,
): AnyJsAstNode | undefined {
  let current = node;
  while (current?.kind === "JS_PARENTHESIZED_EXPRESSION")
    current = current.children()[0];
  return current;
}

/** The identifier binding an identifier expression (`x`) refers to, if it is local. */
export function declarationOf(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
): AnyJsAstNode | undefined {
  const expression = unwrap(node);
  if (expression?.kind !== "JS_IDENTIFIER_EXPRESSION") return undefined;
  const reference = expression.children()[0];
  if (reference?.kind !== "JS_REFERENCE_IDENTIFIER") return undefined;
  return model.binding(reference)?.syntax();
}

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
 * What an expression is, following identifiers bound by `const` to their
 * initializer (a few steps deep). Anything else is returned unchanged.
 */
export function resolveConst(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
): AnyJsAstNode | undefined {
  let current = unwrap(node);
  for (let step = 0; step < 5; step++) {
    const init = constInitializer(declarationOf(current, model));
    if (!init) return current;
    current = init;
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
  if (node.kind === "JS_CALL_EXPRESSION")
    return callee.test(node.callee?.text ?? "");
  if (node.kind !== "JS_IDENTIFIER_EXPRESSION") return false;
  const initializer = boundInitializer(node, model);
  return (
    initializer?.kind === "JS_CALL_EXPRESSION" &&
    callee.test(initializer.callee?.text ?? "")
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
 * Whether an expression is a string fixed in the source: a literal, a template
 * literal, a parenthesised or `+` concatenation, or a same-file `const` initialised
 * that way, where each `${}` and each operand is itself fixed. Nothing in it can
 * change at run time, so it cannot carry caller input.
 */
export function isConstString(
  node: AnyJsAstNode | undefined,
  model: SemanticModel,
  depth = 0,
): boolean {
  const expression = unwrap(node);
  if (!expression || depth > 5) return false;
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
            depth + 1,
          ),
      );
    }
    case "JS_BINARY_EXPRESSION": {
      const binary = expression as JsBinaryExpression;
      return (
        binary.operatorToken === "+" &&
        isConstString(binary.left, model, depth + 1) &&
        isConstString(binary.right, model, depth + 1)
      );
    }
    case "JS_IDENTIFIER_EXPRESSION":
      return isConstString(
        constInitializer(declarationOf(expression, model)),
        model,
        depth + 1,
      );
    default:
      return false;
  }
}

/**
 * Whether a declaration of `define` or `require` names RequireJS's global rather than a
 * local one:
 * an ambient TypeScript declaration (`declare function define`, `declare var define`,
 * `declare global { ... }`), or a file-level `var define;` with no initializer, which
 * leaves an existing global unchanged when the file runs as a script. A `var define;`
 * inside a function is local (`undefined`), so it shadows the global.
 */
export function declaresGlobal(binding: AnyJsAstNode): boolean {
  const up = [...binding.ancestors()];
  if (up.some((a) => a.kind.startsWith("TS_DECLARE"))) return true;
  const [declarator, , declaration, statement, list] = up;
  return (
    declarator?.kind === "JS_VARIABLE_DECLARATOR" &&
    !declarator.children().some((c) => c.kind === "JS_INITIALIZER_CLAUSE") &&
    /^var\b/.test(declaration?.text.trimStart() ?? "") &&
    statement?.kind === "JS_VARIABLE_STATEMENT" &&
    (list?.kind === "JS_MODULE_ITEM_LIST" ||
      list?.kind === "JS_STATEMENT_LIST") &&
    up.length === 6
  );
}
