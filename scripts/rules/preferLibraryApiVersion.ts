import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["preferLibraryApiVersion.js", 1],
    ["preferLibraryApiVersion-lib.js", 0],
    ["lib.ts", 1],
    ["tags-ok.js", 0],
    ["requireApiVersion-case.js", 0],
    ["tags-bad.js", 1],
    ["noOldApiVersion-case.js", 1],
    ["requireApiVersion-empty.js", 1],
    ["tags-plain-block.js", 1],
  ],
  description:
    "Every file, custom modules included, declares `@NApiVersion 2.1`",
  preset: {
    optIn:
      "Oracle makes `@NApiVersion` optional on custom modules, and under a 2.1 script an untagged or 2.0-tagged module runs as 2.1 (verified; a 2.0 script record ran on Rhino); turn it on to require 2.1 everywhere before 2028.2",
  },
  sources: [help("JSDoc tags", "bridgehead_4387808822")],
  verifications: [
    "engine-untagged",
    "engine-tagged-2-0",
    "engine-module-under-2-0-entry",
    "engine-20-to-21-switch",
  ],
} satisfies RuleData;
