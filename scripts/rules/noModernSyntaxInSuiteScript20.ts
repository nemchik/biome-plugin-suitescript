import { help, type RuleData, suitescriptCompat, upgrade } from "../sources.ts";

export default {
  cases: [
    ["syntax-2x-typescript.ts", 0],
    ["es-2x-script-modern-syntax.js", 0],
    ["es-2x-library-modern-syntax.js", 0],
    ["es-2x-and-define-modern-syntax.js", 0],
    ["noSuiteScript20SyntaxError-more.js", 0],
    ["noOldApiVersion-library.js", 1],
    ["noModernSyntaxInSuiteScript20.js", 0],
    ["noModernSyntaxInSuiteScript20-library.js", 1],
    ["noModernSyntaxInSuiteScript20-library-ok.js", 0],
    ["noModernSyntaxInSuiteScript20-implied.js", 2],
    ["noSuiteScript20SyntaxError-runs.js", 4],
    ["noSuiteScript20SyntaxError-client.js", 0],
    ["noModernSyntaxInSuiteScript20-ok.js", 0],
    ["noModernSyntaxInSuiteScript20-21.js", 0],
    ["amd-2x-script-modern-syntax.js", 1],
  ],
  description:
    "No ECMAScript 2015+ syntax (arrow functions, `let`, template literals, shorthand properties, ...) in a file tagged `@NApiVersion` 2.0 or 2.x",
  details: [
    "A library gets one report, on the JSDoc block with its `@NApiVersion` tag: it counts what was found and gives the first line. A script gets one report for each construct.",
    "In a library, the entry script that loads it picks the engine, and the code fails under any 2.0 entry script. `import()` and `import.meta` fail when they run.",
    "`const` is accepted and not reported (C-026), and destructuring written in full runs (verified). Rest and default values in some destructuring patterns are unverified.",
    "What NetSuite cannot parse in a script with `@NScriptType` is `noSuiteScript20SyntaxError`'s.",
    "A TypeScript or ES module source (a top-level `import` or `export`) is skipped: its build decides the syntax NetSuite reads (ADR 0017).",
  ].join("\n\n"),
  example: "noModernSyntaxInSuiteScript20-library.js",
  preset: "recommended",
  sources: [
    upgrade(
      "upgrade skill (conversion guide)",
      "references/conversion-guide.md",
    ),
    help(
      "Enabling SuiteScript 2.1 at the Account Level",
      "section_157960966997",
    ),
    suitescriptCompat(
      "no-2-1-syntax-in-2-0",
      "it reports all destructuring; this rule reports only the shorthand `{ a }` and rest elements and default values, refused under 2.0 in a declaration's array pattern and unverified in other patterns, and not array destructuring or object destructuring written in full, which unrunnable-entry-scripts showed NetSuite runs under 2.0",
    ),
  ],
  tierZero: ["0004-assume-suitescript-2-1-only"],
  verifications: [
    "es2015-syntax-in-2-0-entry",
    "unrunnable-entry-scripts",
    "apiversion-tag-in-library-body",
  ],
} satisfies RuleData;
