import { help, type RuleData, upgrade } from "../sources.ts";

export default {
  cases: [
    ["noUntaggedSuiteScript1.js", 1],
    ["noUntaggedSuiteScript1-nlobj.js", 1],
    ["noUntaggedSuiteScript1-define.js", 0],
    ["noUntaggedSuiteScript1-import-equals.ts", 0],
    ["noUntaggedSuiteScript1-own-define.js", 1],
    ["noUntaggedSuiteScript1-require.js", 0],
    ["noUntaggedSuiteScript1-import.js", 0],
    ["noUntaggedSuiteScript1-tagged.js", 0],
    ["noUntaggedSuiteScript1-plain.js", 0],
    ["r-old-api.js", 0],
    ["noSuiteScript1Api-untagged-client.js", 1],
    ["noSuiteScript1Api-untagged-window.js", 0],
    ["tags-ok.js", 0],
    ["lib.ts", 0],
  ],
  description:
    "No untagged SuiteScript 1.0 file: upgrade it to 2.1 with Oracle's upgrade skill",
  details:
    "Such a file calls `nlapi*`/`nlobj*` and has no `@NApiVersion`, `define`, `require` or `import`.",
  preset: "recommended",
  sources: [
    upgrade(),
    help("Transitioning To SuiteScript 2.1", "article_7161922360"),
  ],
  tierZero: [
    "0004-assume-suitescript-2-1-only",
    "0013-rule-severity-means-it-breaks-or-it-should-not-be-done",
  ],
} satisfies RuleData;
