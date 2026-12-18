import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["noToSource.js", 2],
    ["noToSource-client.js", 0],
    ["noToSource-library.js", 1],
  ],
  description: "No `toSource()`: it throws in SuiteScript 2.1 server scripts",
  preset: "recommended",
  sources: [help("The toSource Method", "subsect_159526567170")],
  verifications: ["to-source"],
} satisfies RuleData;
