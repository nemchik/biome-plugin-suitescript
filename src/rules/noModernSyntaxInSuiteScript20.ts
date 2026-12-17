import {
  type AnyJsAstNode,
  ast,
  defineRule,
  registerDiagnostic,
} from "@biomejs/runtime/plugin";
import {
  FILE_ROOTS,
  fileComments,
  isLibraryModule,
  suiteScript20Tag,
} from "../lib/tags.ts";

// Tier 1, Oracle's upgrade skill (`netsuite-suitescript-upgrade/references/conversion-guide.md`,
// step 2c, "Target 2.1 Only"): "Use `@NApiVersion 2.1` (not 2.0 or 2.x) to enable modern
// JavaScript features", with a table marking `let`, arrow functions, template literals,
// destructuring, `for...of` loops, promises and `async`/`await` as "No" in 2.0.
// Tier 3, Oracle help, "Enabling SuiteScript 2.1 at the Account Level" (section_157960966997):
// "scripts annotated with @NApiVersion 2.x or 2.0 still use SuiteScript 2.0 syntax rules
// when uploaded. Consequently, a script that contains syntax supported only in SuiteScript
// 2.1 returns a syntax error." "Troubleshooting SuiteScript 2.1 Migration Issues"
// (article_0827015351): "SuiteScript validates the script according to its @NApiVersion
// value." "Reserved Words as Identifiers" (subsect_158755288674) puts 2.0 at "ECMAScript
// 5.1", so the rule reports the ECMAScript 2015 and later syntax below.
// The upload fails, so the rule is `error` (ADR 0013), and it reports only files tagged
// `@NApiVersion 2.0` or `2.x` (`2.X` counts). Tier 0, ADR 0004 assumes 2.1 only; like
// noOldApiVersion, this rule exists to flag what a 2.0 tag breaks.
// `const` is not reported: the skill says 2.0 lacks it, but Oracle's "Reassignment of const
// Variables" page runs `const` in a 2.0 script (C-026, unverified).
// Unverified: no 2.0-tagged file has been uploaded (docs/research/suitescript-2-0-vs-2-1.md, D-15).
// A library module (no `@NScriptType`, no implied script type) gets its own message:
// its tag does not choose its engine, the entry script that loads it does, and
// ES2015+ syntax in it fails with a syntax error under any 2.0 entry script, whatever
// the library's tag says (verified 2026.2:
// docs/verification/results/apiversion-tag-in-library-body.md). An entry script keeps
// the message about its own tag, which sets its script record's API version
// (docs/verification/results/script-record-api-version.md).
const SYNTAX_LABEL_BY_KIND: Record<string, string> = {
  JS_ARRAY_ASSIGNMENT_PATTERN: "Destructuring",
  JS_ARRAY_BINDING_PATTERN: "Destructuring",
  JS_ARROW_FUNCTION_EXPRESSION: "An arrow function",
  JS_BIGINT_LITERAL_EXPRESSION: "A BigInt literal",
  JS_CLASS_DECLARATION: "A class",
  JS_CLASS_EXPRESSION: "A class",
  JS_COMPUTED_MEMBER_NAME: "A computed property name",
  JS_EXPORT: "An ES module export",
  JS_FOR_OF_STATEMENT: "A for...of loop",
  JS_IMPORT: "An ES module import",
  JS_IMPORT_CALL_EXPRESSION: "A dynamic import()",
  JS_IMPORT_META_EXPRESSION: "import.meta",
  JS_METHOD_OBJECT_MEMBER: "A shorthand method",
  JS_NEW_TARGET_EXPRESSION: "new.target",
  JS_OBJECT_ASSIGNMENT_PATTERN: "Destructuring",
  JS_OBJECT_BINDING_PATTERN: "Destructuring",
  JS_REST_PARAMETER: "A rest parameter",
  JS_SHORTHAND_PROPERTY_OBJECT_MEMBER: "A shorthand property",
  JS_SPREAD: "Spread syntax",
  JS_TEMPLATE_EXPRESSION: "A template literal",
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
function modernSyntax(node: AnyJsAstNode): string | undefined {
  const byKind = SYNTAX_LABEL_BY_KIND[node.kind];
  if (byKind) return byKind;
  switch (node.kind) {
    case "JS_VARIABLE_DECLARATION":
    case "JS_FOR_VARIABLE_DECLARATION":
      return node.kindToken === "let" ? "A let declaration" : undefined;
    case "JS_FUNCTION_DECLARATION":
    case "JS_FUNCTION_EXPRESSION":
      if (node.asyncToken) return "An async function";
      return node.starToken ? "A generator function" : undefined;
    case "JS_FORMAL_PARAMETER":
      return node.initializer ? "A default parameter" : undefined;
    case "JS_STATIC_MEMBER_EXPRESSION":
    case "JS_BINARY_EXPRESSION":
    case "JS_LOGICAL_EXPRESSION":
    case "JS_ASSIGNMENT_EXPRESSION":
      return OPERATORS[node.operatorToken ?? ""];
    case "JS_COMPUTED_MEMBER_EXPRESSION":
    case "JS_CALL_EXPRESSION":
      return node.optionalChainToken ? "Optional chaining" : undefined;
    default:
      return undefined;
  }
}

export const noModernSyntaxInSuiteScript20 = defineRule({
  query: ast(...FILE_ROOTS),
  run(root) {
    const comments = fileComments(root);
    const tag = suiteScript20Tag(comments);
    if (!tag) return;
    const library = isLibraryModule(root, comments);
    const visit = (node: AnyJsAstNode) => {
      const syntax = modernSyntax(node);
      if (syntax) {
        registerDiagnostic(
          node,
          "error",
          library
            ? `${syntax} is SuiteScript 2.1 syntax, but this library is tagged @NApiVersion ${tag.value}: a library's tag does not choose its engine, the entry script that loads it does, and this code fails under any 2.0 entry script. Tag it 2.1.`
            : `${syntax} is SuiteScript 2.1 syntax: this file is tagged @NApiVersion ${tag.value}, so it fails to upload. Change the tag to 2.1.`,
        );
      }
      for (const child of node.children()) visit(child);
    };
    visit(root);
  },
});
