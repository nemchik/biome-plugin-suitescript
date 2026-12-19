import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["minimal-second-define.js", 0],
    ["noSuiteScript21OnlyModule.js", 6],
    ["noSuiteScript21OnlyModule-2x.js", 0],
    ["noSuiteScript21OnlyModule-client.js", 0],
    ["noSuiteScript21OnlyDependency-client.js", 0],
    ["noSuiteScript21OnlyModule-21.js", 0],
  ],
  description:
    "A server script with `@NScriptType`, tagged `@NApiVersion` 2.0 or 2.x, has no 2.1-only module (`N/llm`, `N/pgp`, `N/crypto/random`, ...) as a `define` dependency (NetSuite refuses its script record, verified, whatever the account's 2.x preference)",
  preset: "minimal",
  sources: [help("SuiteScript 2.1 Modules", "chapter_4220488571")],
  tierZero: ["0004-assume-suitescript-2-1-only"],
  verifications: ["suitescript-2-1-only-modules", "unrunnable-entry-scripts"],
} satisfies RuleData;
