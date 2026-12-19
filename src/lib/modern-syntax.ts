import type { AnyJsAstNode } from "@biomejs/runtime/plugin";

/** ECMAScript 2015+ syntax in a file tagged 2.0 or 2.x. */
export interface ModernSyntax {
  label: string;
  /**
   * True when NetSuite was seen refusing the script record of a 2.0 script for this
   * exact syntax: Rhino cannot parse it (verified 2026.2,
   * docs/verification/results/es2015-syntax-in-2-0-entry.md,
   * unrunnable-entry-scripts.md).
   */
  refused: boolean;
}

// Each kind with `refused` true was tested in a 2.0 Suitelet, on its own (an ES module
// `import` and `export` each alone too), and NetSuite refused the script record
// (verified 2026.2: es2015-syntax-in-2-0-entry.md, unrunnable-entry-scripts.md); an arrow
// function was refused in a 2.0 client script too. `refused` false marks a kind not
// tested, or one that deploys and fails only when its line runs (`import()`,
// `import.meta`). Destructuring itself is not here: Rhino parses and runs array patterns
// and object patterns written in full (`var { a: a } = o`, `({ a: a } = o)`). What it
// refuses is the shorthand `{ a }` and, in a declaration's array pattern, a rest
// element or a default value.
const BY_KIND: Record<string, ModernSyntax> = {
  JS_ARRAY_ASSIGNMENT_PATTERN_REST_ELEMENT: {
    label: "A rest element in destructuring",
    refused: false,
  },
  JS_ARRAY_BINDING_PATTERN_REST_ELEMENT: {
    label: "A rest element in destructuring",
    refused: true,
  },
  JS_ARROW_FUNCTION_EXPRESSION: { label: "An arrow function", refused: true },
  JS_BIGINT_LITERAL_EXPRESSION: { label: "A BigInt literal", refused: true },
  JS_CLASS_DECLARATION: { label: "A class", refused: true },
  JS_CLASS_EXPRESSION: { label: "A class", refused: true },
  JS_COMPUTED_MEMBER_NAME: { label: "A computed property name", refused: true },
  JS_EXPORT: { label: "An ES module export", refused: true },
  JS_FOR_OF_STATEMENT: { label: "A for...of loop", refused: true },
  JS_IMPORT: { label: "An ES module import", refused: true },
  // Parsed, then a ReferenceError when the line runs: path-dependent.
  JS_IMPORT_CALL_EXPRESSION: { label: "A dynamic import()", refused: false },
  JS_IMPORT_META_EXPRESSION: { label: "import.meta", refused: false },
  JS_METHOD_OBJECT_MEMBER: { label: "A shorthand method", refused: true },
  JS_NEW_TARGET_EXPRESSION: { label: "new.target", refused: true },
  JS_OBJECT_ASSIGNMENT_PATTERN_REST: {
    label: "A rest element in destructuring",
    refused: false,
  },
  JS_OBJECT_ASSIGNMENT_PATTERN_SHORTHAND_PROPERTY: {
    label: "A shorthand property in destructuring",
    refused: true,
  },
  JS_OBJECT_BINDING_PATTERN_REST: {
    label: "A rest element in destructuring",
    refused: false,
  },
  JS_OBJECT_BINDING_PATTERN_SHORTHAND_PROPERTY: {
    label: "A shorthand property in destructuring",
    refused: true,
  },
  JS_REST_PARAMETER: { label: "A rest parameter", refused: true },
  JS_SHORTHAND_PROPERTY_OBJECT_MEMBER: {
    label: "A shorthand property",
    refused: true,
  },
  JS_SPREAD: { label: "Spread syntax", refused: true },
  JS_TEMPLATE_EXPRESSION: { label: "A template literal", refused: true },
};

const OPERATORS: Record<string, string> = {
  "??": "The ?? operator",
  "??=": "The ??= operator",
  "?.": "Optional chaining",
  "**": "The ** operator",
  "**=": "The **= operator",
  "&&=": "The &&= operator",
  "||=": "The ||= operator",
};

/** What ECMAScript 2015+ syntax a node is, or undefined when it is ECMAScript 5.1. */
export function modernSyntax(node: AnyJsAstNode): ModernSyntax | undefined {
  const byKind = BY_KIND[node.kind];
  if (byKind) return byKind;
  switch (node.kind) {
    case "JS_VARIABLE_DECLARATION":
      return node.kindToken === "let"
        ? { label: "A let declaration", refused: true }
        : undefined;
    case "JS_FOR_VARIABLE_DECLARATION":
      return node.kindToken === "let"
        ? { label: "A let declaration", refused: true }
        : undefined;
    case "JS_FUNCTION_DECLARATION":
    case "JS_FUNCTION_EXPRESSION": {
      if (node.asyncToken) return { label: "An async function", refused: true };
      return node.starToken
        ? { label: "A generator function", refused: true }
        : undefined;
    }
    case "JS_FORMAL_PARAMETER":
      return node.initializer
        ? { label: "A default parameter", refused: true }
        : undefined;
    case "JS_STATIC_MEMBER_EXPRESSION":
    case "JS_BINARY_EXPRESSION":
    case "JS_LOGICAL_EXPRESSION":
    case "JS_ASSIGNMENT_EXPRESSION": {
      const label = OPERATORS[node.operatorToken ?? ""];
      return label ? { label, refused: true } : undefined;
    }
    case "JS_COMPUTED_MEMBER_EXPRESSION":
    case "JS_CALL_EXPRESSION":
      return node.optionalChainToken
        ? { label: "Optional chaining", refused: true }
        : undefined;
    // A default value: refused in a declaration's array pattern, not tested elsewhere.
    case "JS_ARRAY_BINDING_PATTERN_ELEMENT":
      return node.init
        ? { label: "A default value in destructuring", refused: true }
        : undefined;
    case "JS_ARRAY_ASSIGNMENT_PATTERN_ELEMENT":
    case "JS_OBJECT_ASSIGNMENT_PATTERN_PROPERTY":
    case "JS_OBJECT_BINDING_PATTERN_PROPERTY":
      return node.init
        ? { label: "A default value in destructuring", refused: false }
        : undefined;
    default:
      return undefined;
  }
}
