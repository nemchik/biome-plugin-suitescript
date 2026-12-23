import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["preferLibraryApiVersion.js", 1],
    ["preferLibraryApiVersion-lib.js", 0],
    ["preferLibraryApiVersion-import.ts", 1],
    ["preferLibraryApiVersion-object.js", 1],
    ["preferLibraryApiVersion-umd.js", 0],
    ["preferLibraryApiVersion-build.js", 0],
    ["lib.ts", 0],
    ["noOldApiVersion-library.js", 0],
    ["requireValidApiVersion-library.js", 0],
    ["matrix-untagged-amd.js", 0],
    ["tags-ok.js", 0],
    ["tags-bad.js", 0],
    ["requireApiVersion-empty.js", 0],
    ["tags-plain-block.js", 0],
    ["noUntaggedSuiteScript1.js", 0],
  ],
  description:
    "A library (a module that is not a script) has an `@NApiVersion` tag, which Oracle makes optional there",
  details:
    "It reports a library only when `define()` is a statement at the top level of the file, or when an ES module imports or re-exports an `N/` module. A UMD library, whose `define()` is behind a check, is not reported: that code also runs outside NetSuite, and most often someone else wrote it.",
  preset: "strict",
  sources: [help("JSDoc tags", "bridgehead_4387808822")],
  verifications: [
    "engine-untagged",
    "engine-tagged-2-0",
    "engine-module-under-2-0-entry",
    "engine-20-to-21-switch",
  ],
} satisfies RuleData;
