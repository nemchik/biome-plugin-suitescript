import {
  type AnyJsAstNode,
  ast,
  defineRule,
  registerDiagnostic,
} from "@biomejs/runtime/plugin";
import { modernSyntax } from "../lib/modern-syntax.ts";
import { declaredType } from "../lib/script-side.ts";
import {
  FILE_ROOTS,
  fileComments,
  isLibraryModule,
  suiteScript20Tag,
} from "../lib/tags.ts";
import { isTypeScriptSource } from "../lib/typescript-source.ts";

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
// 5.1", so the rule reports the ECMAScript 2015 and later syntax in src/lib/modern-syntax.ts.
// Verified at 2026.2 by hand (docs/verification/results/es2015-syntax-in-2-0-entry.md,
// D-15): the file itself uploads, but NetSuite cannot create a script record from a 2.0
// or 2.x entry file with this syntax (the UI's "Create Script Record" fails with "Fail to
// evaluate script ... syntax error"; SDF validate passes and deploy fails at object
// creation with "SuiteScript 2.0 entry point scripts must implement one script type
// function."), and when SDF swaps such code into an existing 2.0 record's file, the
// script fails at run time with "syntax error". So "fails to upload" is imprecise.
// The code fails, so the rule is `error` (ADR 0013), and it reports only files tagged
// `@NApiVersion 2.0` or `2.x` (`2.X` counts). Tier 0, ADR 0004 names it among the rules
// that flag what a 2.0 or 2.x tag breaks.
// A bare `const` is not reported: the skill says 2.0 lacks it, but Rhino accepts it at
// every stage (verified on the same page, C-026), as a function-scoped binding whose
// reassignment is silently ignored. That is non-standard but does not fail, and the 2.0
// tag itself is already reported by noOldApiVersion. `let` is reported: it fails.
// A library module (no `@NScriptType`, no implied script type) gets its own message:
// its tag does not choose its engine, the entry script that loads it does, and
// ES2015+ syntax in it fails with a syntax error under any 2.0 entry script, whatever
// the library's tag says (verified 2026.2:
// docs/verification/results/apiversion-tag-in-library-body.md). An entry script keeps
// the message about its own tag, which sets its script record's API version
// (docs/verification/results/script-record-api-version.md).
// Destructuring itself is not reported: Rhino parses and runs array patterns and object
// patterns written in full (`var { a: a } = o`, `({ a: a } = o)`); it refuses the
// shorthand `{ a }` and, in a declaration's array pattern, a rest element or a default
// value (verified 2026.2, docs/verification/results/unrunnable-entry-scripts.md, which
// corrects es2015-syntax-in-2-0-entry.md: its destructuring case was the shorthand).
// Split for `minimal` (#257): in a script with `@NScriptType`, the kinds NetSuite was
// seen refusing (`refused` in src/lib/modern-syntax.ts) are noSuiteScript20SyntaxError's.
// This rule keeps libraries, scripts with an implied type, the kinds not tested (rest
// and default values in other patterns, unverified) and `import()` and `import.meta`,
// which fail only when their line runs. A TypeScript source is skipped: NetSuite runs
// the compiled file, whose syntax the build target decides (#257 review).
export const noModernSyntaxInSuiteScript20 = defineRule({
  query: ast(...FILE_ROOTS),
  run(root, context) {
    if (isTypeScriptSource(context.filePath)) return;
    const comments = fileComments(root);
    const tag = suiteScript20Tag(comments);
    if (!tag) return;
    const library = isLibraryModule(root, comments);
    const declared = !!declaredType(root);
    const visit = (node: AnyJsAstNode) => {
      const found = modernSyntax(node);
      const syntax =
        found && !(declared && found.refused) ? found.label : undefined;
      if (syntax) {
        registerDiagnostic(
          node,
          "error",
          library
            ? `${syntax} is SuiteScript 2.1 syntax, but this library is tagged @NApiVersion ${tag.value}: a library's tag does not choose its engine, the entry script that loads it does, and this code fails under any 2.0 entry script. Tag it 2.1.`
            : `${syntax} is SuiteScript 2.1 syntax, but this file is tagged @NApiVersion ${tag.value}, so it fails under SuiteScript 2.0. Change the tag to 2.1.`,
        );
      }
      for (const child of node.children()) visit(child);
    };
    visit(root);
  },
});
