import { help, type RuleData, suitescriptCompat } from "../sources.ts";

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
    "A server script with `@NScriptType`, tagged `@NApiVersion` 2.0 or 2.x, has no 2.1-only module (`N/llm`, `N/pgp`, `N/crypto/random`, ...) as a `define` dependency (NetSuite refuses its script record: verified for each module in a 2.0 server script, and for `N/llm` under 2.x; the others are counted under 2.x since NetSuite evaluates a 2.x file with the same module loader, ADR 0016's one-mechanism amendment)",
  preset: "minimal",
  sources: [
    help("SuiteScript 2.1 Modules", "chapter_4220488571"),
    suitescriptCompat("no-2-1-modules-in-2-0"),
  ],
  splitFrom: "noSuiteScript21OnlyModule",
  tierZero: [
    "0004-assume-suitescript-2-1-only",
    "0016-minimal-reports-only-verified-unrunnable-files",
  ],
  verifications: ["suitescript-2-1-only-modules", "unrunnable-entry-scripts"],
} satisfies RuleData;
