import {
  acdvs,
  btonasse,
  help,
  type RuleData,
  suitescriptCompat,
  upgrade,
} from "../sources.ts";

export default {
  cases: [
    ["noOldApiVersion.js", 1],
    ["noOldApiVersion-1.js", 1],
    ["noOldApiVersion-case.js", 1],
    ["es-2x-script-modern-syntax.js", 1],
    ["es-2x-library-modern-syntax.js", 1],
    ["es-2x-and-define-modern-syntax.js", 1],
    ["noOldApiVersion-only.js", 1],
    ["tags-bad.js", 1],
    ["tags-ok.js", 0],
    ["requireApiVersion-invalid.js", 0],
    ["requireApiVersion-empty.js", 0],
    ["noOldApiVersion-library.js", 1],
    ["matrix-renamed-restlet.js", 1],
  ],
  description:
    "No `@NApiVersion` 1.0, 2.0 or 2.x: NetSuite removes them in 2028.2; upgrade to 2.1 with Oracle's upgrade skill",
  details:
    "A library's tag does not pick its engine; the entry script's does (verified).",
  preset: "recommended",
  sources: [
    upgrade(),
    help("Transitioning To SuiteScript 2.1", "article_7161922360"),
    acdvs("api-version"),
    btonasse("api-version"),
    suitescriptCompat(
      "require-explicit-api-version",
      "it reports only `2.x`, as an option, and accepts `2.0`; this rule reports 1.0, 2.0 and 2.x",
    ),
  ],
  tierZero: [
    "0004-assume-suitescript-2-1-only",
    "0013-rule-severity-means-it-breaks-or-it-should-not-be-done",
  ],
  verifications: [
    "apiversion-tag-in-library-body",
    "script-record-api-version",
  ],
} satisfies RuleData;
