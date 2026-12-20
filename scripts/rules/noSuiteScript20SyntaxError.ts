import { help, type RuleData, upgrade } from "../sources.ts";

export default {
  cases: [
    ["syntax-2x-typescript.ts", 0],
    ["noSuiteScript20SyntaxError-more.js", 9],
    ["noModernSyntaxInSuiteScript20.js", 17],
    ["noSuiteScript20SyntaxError-runs.js", 0],
    ["noSuiteScript20SyntaxError-client.js", 1],
    ["noOldApiVersion-library.js", 0],
    ["noModernSyntaxInSuiteScript20-ok.js", 0],
    ["noModernSyntaxInSuiteScript20-21.js", 0],
  ],
  description:
    "A script with `@NScriptType`, tagged `@NApiVersion` 2.0 or 2.x, has none of the ECMAScript 2015+ syntax NetSuite cannot parse under 2.0 (arrow functions, `let`, classes, spread, `??`, shorthand `{ a }`, ...): NetSuite refuses its script record (verified for each kind in a server script, and for an arrow function in a client script)",
  preset: "minimal",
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
  tierZero: [
    "0004-assume-suitescript-2-1-only",
    "0016-minimal-reports-only-verified-unrunnable-files",
  ],
  verifications: ["es2015-syntax-in-2-0-entry", "unrunnable-entry-scripts"],
} satisfies RuleData;
