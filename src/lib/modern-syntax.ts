import type { AnyJsAstNode } from "@biomejs/runtime/plugin";
import { hasModuleSyntax } from "./biome-modules.ts";
import { classify } from "./classify.ts";
import type { SplitFinding } from "./split.ts";
import { fileComments, firstLine, suiteScript20Tag, type Tag } from "./tags.ts";
import { isTypeScriptSource } from "./typescript-source.ts";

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

// Each kind with `refused` true was tested in a 2.0 Suitelet, on its own, and NetSuite
// refused the script record (verified 2026.2: es2015-syntax-in-2-0-entry.md,
// unrunnable-entry-scripts.md); an arrow function was refused in a 2.0 client script too.
// `refused` false marks a kind not tested, or one that deploys and fails only when its
// line runs (`import()`, `import.meta`). Destructuring itself is not here: Rhino parses
// and runs array patterns and object patterns written in full (`var { a: a } = o`,
// `({ a: a } = o)`). What it refuses is the shorthand `{ a }` and, in a declaration's
// array pattern, a rest element or a default value. An ES module `import` and `export`
// were refused too, but are not here: a file with either is a build source, which is
// skipped (#289).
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
  JS_FOR_OF_STATEMENT: { label: "A for...of loop", refused: true },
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

/**
 * ECMAScript 2015+ syntax in a file tagged 2.0 or 2.x: noModernSyntaxInSuiteScript20's,
 * or noSuiteScript20SyntaxError's when unrunnable.
 */
export interface ModernSyntaxFinding extends SplitFinding {
  /** What was found, for the message: one construct, or for a library all of them. */
  label: string;
}

/**
 * The file's 2.0 or 2.x `@NApiVersion` tag and the ECMAScript 2015+ syntax below `root`,
 * in source order; undefined when the file is not tagged 2.0 or 2.x, or is a build
 * source, TypeScript or an ES module (NetSuite runs the compiled file, whose syntax the
 * build target decides, ADR 0017).
 * Unrunnable: a kind marked `refused` in a script with a valid `@NScriptType`, server or
 * client, since NetSuite cannot parse it to create the script record (2.x included: the
 * same Rhino parser reads both, ADR 0016). Not: libraries, scripts whose type is only
 * implied, and the kinds not refused.
 * A library gets one finding for the whole file, on the tag's comment (#294): the fix is
 * one tag, however much syntax there is.
 */
export function modernSyntaxFindings(
  root: AnyJsAstNode,
  filePath: string,
): { tag: Tag; findings: ModernSyntaxFinding[] } | undefined {
  if (isTypeScriptSource(filePath) || hasModuleSyntax(root)) return undefined;
  const tag = suiteScript20Tag(fileComments(root));
  if (!tag) return undefined;
  const { declaredType, library } = classify(root);
  const declared = !!declaredType;
  const findings: ModernSyntaxFinding[] = [];
  const visit = (node: AnyJsAstNode) => {
    const found = modernSyntax(node);
    if (found) {
      findings.push({
        label: found.label,
        node,
        unrunnable: declared && found.refused,
      });
    }
    for (const child of node.children()) visit(child);
  };
  visit(root);
  if (library && findings.length > 0) {
    const label = summary(
      findings,
      firstLine(root, (node) => !!modernSyntax(node)),
    );
    return {
      findings: [{ label, node: tag.comment, unrunnable: false }],
      tag,
    };
  }
  return { findings, tag };
}

/** `3 places, the first on line 7: a let declaration (2), an arrow function (1)`. */
function summary(findings: ModernSyntaxFinding[], line: number): string {
  const counts = new Map<string, number>();
  for (const { label } of findings) {
    const kind = label.replace(/^(?:An?|The|Optional|Spread)\b/, (word) =>
      word.toLowerCase(),
    );
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
  }
  if (findings.length === 1)
    return `1 place, on line ${line}: ${[...counts.keys()]}`;
  const kinds = [...counts].map(([kind, count]) => `${kind} (${count})`);
  return `${findings.length} places, the first on line ${line}: ${kinds.join(", ")}`;
}

/** What ECMAScript 2015+ syntax a node is, or undefined when it is ECMAScript 5.1. */
export function modernSyntax(node: AnyJsAstNode): ModernSyntax | undefined {
  const byKind = BY_KIND[node.kind];
  if (byKind) return byKind;
  switch (node.kind) {
    case "JS_VARIABLE_DECLARATION":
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
