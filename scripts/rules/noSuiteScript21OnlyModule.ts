import { help, type RuleData, suitescriptCompat } from "../sources.ts";

export default {
  cases: [
    ["esm-2x-new-module.js", 0],
    ["esm-2x-new-module.ts", 1],
    ["esm-2x-reexport.js", 0],
    ["esm-2x-reexport.ts", 0],
    ["esm-2x-reexport-library.js", 1],
    ["esm-2x-reexport-client.js", 0],
    ["esm-2x-reexport-names.ts", 3],
    ["esm-ambient-module.ts", 0],
    ["esm-empty-specifiers.js", 2],
    ["define-factory-2-0.js", 0],
    ["noSuiteScript21OnlyModule.js", 0],
    ["noSuiteScript21OnlyDependency-client.js", 1],
    ["noSuiteScript21OnlyModule-2x.js", 1],
    ["noSuiteScript21OnlyModule-client.js", 0],
    ["noSuiteScript21OnlyModule-21.js", 0],
    ["noSuiteScript21OnlyModule-import-type.ts", 0],
    ["noSuiteScript21OnlyModule-import-type-specifier.ts", 1],
  ],
  description:
    "No 2.1-only module (`N/llm`, `N/pgp`, `N/dataStore`, ...) in a file tagged `@NApiVersion` 2.0 or 2.x (verified for all six)",
  details:
    "`N/crypto/random` is reported only in server scripts. A `define` dependency of a server script with `@NScriptType` is `noSuiteScript21OnlyDependency`'s, and so is an import or re-export that the build of such a script's ES module keeps as a dependency.",
  preset: "recommended",
  sources: [
    help("SuiteScript 2.1 Modules", "chapter_4220488571"),
    suitescriptCompat("no-2-1-modules-in-2-0"),
  ],
  tierZero: ["0004-assume-suitescript-2-1-only"],
  verifications: ["suitescript-2-1-only-modules"],
} satisfies RuleData;
