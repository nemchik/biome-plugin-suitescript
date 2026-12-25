import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 1],
    ["class-members-client-script.js", 1],
    ["noConflictingClientScriptProps-both.js", 9],
    ["noConflictingClientScriptProps-branches.js", 0],
    ["noConflictingClientScriptProps-own.js", 0],
    ["noConflictingClientScriptProps-no-suitescript.js", 0],
  ],
  description:
    "Do not set both `clientScriptFileId` and `clientScriptModulePath` on a form",
  details:
    "Oracle says setting the second one throws `PROPERTY_VALUE_CONFLICT`. That is unverified. Reported when one run of the code may set both, so not in the two branches of an `if` or when a `return` stands between them. What only a loop's next pass sets is not reported. Two conditions are not compared: `if (a)` and then `if (!a)` is reported. Checked in SuiteScript only, and not on one of the project's own modules or objects.",
  preset: "recommended",
  sources: [help("Form.clientScriptModulePath", "section_4625445350")],
} satisfies RuleData;
