import { help, type RuleData, upgrade } from "../sources.ts";

export default {
  cases: [
    ["noOldApiVersion-library.js", 1],
    ["noModernSyntaxInSuiteScript20.js", 0],
    ["noSuiteScript20SyntaxError-runs.js", 2],
    ["noSuiteScript20SyntaxError-client.js", 1],
    ["noModernSyntaxInSuiteScript20-ok.js", 0],
    ["noModernSyntaxInSuiteScript20-21.js", 0],
  ],
  description:
    "No ECMAScript 2015+ syntax (arrow functions, `let`, template literals, object destructuring, ...) in a file tagged `@NApiVersion` 2.0 or 2.x: in a library, the entry script that loads it picks the engine, and the code fails under any 2.0 entry script; `import()` and `import.meta` fail when they run; client scripts were not tested (`const` is accepted and not reported, C-026, and array destructuring runs, verified). What NetSuite cannot parse in a server script with `@NScriptType` is `noSuiteScript20SyntaxError`'s",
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
  ],
  tierZero: ["0004-assume-suitescript-2-1-only"],
  verifications: [
    "es2015-syntax-in-2-0-entry",
    "unrunnable-entry-scripts",
    "apiversion-tag-in-library-body",
  ],
} satisfies RuleData;
