import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["preferLibraryApiVersion.js", 1],
    ["preferLibraryApiVersion-lib.js", 0],
    ["preferLibraryApiVersion-import.ts", 1],
    ["preferLibraryApiVersion-object.js", 1],
    ["preferLibraryApiVersion-umd.js", 0],
    ["matrix-suitescript-umd-n-module.js", 1],
    ["matrix-suitescript-require-list.js", 0],
    ["matrix-suitescript-require-name.js", 0],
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
    "It reports a library only when it is SuiteScript: `define()` is a statement at the top level of the file, or the file names an `N/` module in a `define()`, an `import`, an `export ... from` or a `require()`. A UMD library, whose `define()` is behind a check, is not reported when it names no `N/` module: that code also runs outside NetSuite, and most often someone else wrote it. Nor is a file that calls `require()` and is no module: `requireDefine` reports a top-level `require([...])` in place of `define`.",
  preset: "strict",
  sources: [help("JSDoc tags", "bridgehead_4387808822")],
  verifications: [
    "engine-untagged",
    "engine-tagged-2-0",
    "engine-module-under-2-0-entry",
    "engine-20-to-21-switch",
  ],
} satisfies RuleData;
