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
  details:
    "One search or query can replace a loop that only reads. It cannot replace one that loads, changes and saves each record. There, find the records with one search before the loop, change body fields with `record.submitFields()` where it fits (see `noRecordLoadForFieldUpdate`), and consider a Map/Reduce script: the SAFE guide suggests one for large sets of records (1000 or more). NetSuite calls its `map` and `reduce` once per key, so a load directly in one is not reported.",
  preset: "recommended",
  sources: [safe()],
  verifications: ["governance-lookup-fields"],
} satisfies RuleData;
