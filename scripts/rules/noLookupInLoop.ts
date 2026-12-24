import { type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["r-loops.js", 3],
    ["noLookupInLoop.js", 13],
    ["noLookupInLoop-once.js", 0],
    ["noLookupInLoop-mapreduce.js", 1],
    ["noLookupInLoop-import.ts", 2],
    ["noLookupInLoop-require.js", 3],
    ["noLookupInLoop-import-default.ts", 5],
    ["noLookupInLoop-umd.js", 2],
    ["noLookupInLoop-umd-named.js", 1],
    ["noLookupInLoop-umd-other.js", 0],
    // Names of modules that the file gives to something else.
    ["noLookupInLoop-not-modules.js", 0],
    ["noLookupInLoop-plain-module.js", 0],
    ["noLookupInLoop-split-call.js", 2],
    ["define-this-parameter.ts", 1],
    // One is missed: a bare call of a named import (#323).
    ["matrix-mixed-import.ts", 1],
    ["matrix-split-calls.js", 1],
    ["matrix-this-parameter.ts", 2],
    ["matrix-split-after-dot.js", 1],
    ["class-members-parameters.js", 0],
    ["class-members-require.js", 1],
    ["class-members-umd.js", 1],
  ],
  description:
    "No `record.load`, `query.runSuiteQL`, `search.create`, `search.load` or `search.lookupFields` inside loops or `forEach`/`each`/`map` callbacks",
  details:
    'One search or query can replace a loop that only reads. It cannot replace one that loads, changes and saves each record. There, find the records with one search before the loop, change body fields with `record.submitFields()` where it fits (see `noRecordLoadForFieldUpdate`), and consider a Map/Reduce script: the SAFE guide suggests one for large sets of records (1000 or more). NetSuite calls its `map` and `reduce` once per key, so a load directly in one is not reported.\n\nThe rule reads which module a name holds from `define`, `require` or `import`, or, in a factory that a UMD wrapper passes to `define`, from the usual name (`record` for `N/record`). A name the file gives to anything else is not reported, nor is a call without its module: `load()` after `const { load } = record` or `import { load } from "N/record"`.',
  preset: "recommended",
  sources: [safe()],
  verifications: ["governance-lookup-fields"],
} satisfies RuleData;
