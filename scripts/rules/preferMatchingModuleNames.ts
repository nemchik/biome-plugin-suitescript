import { acdvs, btonasse, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["preferMatchingModuleNames-underscore.js", 3],
    ["preferMatchingModuleNames-import.js", 2],
  ],
  description:
    "Conventional identifier per `N/` module (`N/record` -> `record`, or `_record` when unused)",
  example: "bad.js",
  preset: "all",
  sources: [acdvs("module-vars"), btonasse("module-vars")],
} satisfies RuleData;
