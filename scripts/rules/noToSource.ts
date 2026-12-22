import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["noToSource.js", 2],
    ["noToSource-client.js", 1],
    ["noToSource-client.ts", 1],
    ["noToSource-library.js", 1],
  ],
  description:
    "No `toSource()`: it throws in SuiteScript 2.1 (verified in a server script, unverified in a client script)",
  preset: "recommended",
  sources: [help("The toSource Method", "subsect_159526567170")],
  verifications: ["to-source", "client-globals-and-record-id"],
} satisfies RuleData;
