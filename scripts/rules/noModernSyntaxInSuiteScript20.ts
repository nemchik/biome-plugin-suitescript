import { help, type RuleData, suitescriptCompat, upgrade } from "../sources.ts";

export default {
  cases: [
    ["syntax-2x-typescript.ts", 0],
    ["noSuiteScript20SyntaxError-more.js", 0],
    ["noOldApiVersion-library.js", 1],
    ["noModernSyntaxInSuiteScript20.js", 0],
    ["noSuiteScript20SyntaxError-runs.js", 4],
    ["noSuiteScript20SyntaxError-client.js", 0],
    ["noModernSyntaxInSuiteScript20-ok.js", 0],
    ["noModernSyntaxInSuiteScript20-21.js", 0],
  ],
  description:
    "No ECMAScript 2015+ syntax (arrow functions, `let`, template literals, shorthand properties, ...) in a file tagged `@NApiVersion` 2.0 or 2.x: in a library, the entry script that loads it picks the engine, and the code fails under any 2.0 entry script; `import()` and `import.meta` fail when they run; rest and default values in some destructuring patterns are unverified (`const` is accepted and not reported, C-026, and destructuring written in full runs, verified). What NetSuite cannot parse in a script with `@NScriptType` is `noSuiteScript20SyntaxError`'s",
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
      "it reports all destructuring; this rule does not, since unrunnable-entry-scripts verified that NetSuite runs array destructuring and object destructuring written in full under 2.0",
    ),
  ],
  tierZero: ["0004-assume-suitescript-2-1-only"],
  verifications: [
    "es2015-syntax-in-2-0-entry",
    "unrunnable-entry-scripts",
    "apiversion-tag-in-library-body",
  ],
} satisfies RuleData;
