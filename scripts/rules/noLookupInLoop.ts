import { type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["r-loops.js", 3],
    ["noLookupInLoop.js", 13],
    ["noLookupInLoop-once.js", 0],
    ["noLookupInLoop-mapreduce.js", 1],
    ["noLookupInLoop-import.ts", 2],
    ["noLookupInLoop-require.js", 3],
    ["noLookupInLoop-umd.js", 2],
    ["noLookupInLoop-split-call.js", 2],
    ["define-this-parameter.ts", 1],
  ],
  description:
    "No `record.load`, `query.runSuiteQL`, `search.create`, `search.load` or `search.lookupFields` inside loops or `forEach`/`each`/`map` callbacks",
  preset: "recommended",
  sources: [safe()],
  verifications: ["governance-lookup-fields"],
} satisfies RuleData;
