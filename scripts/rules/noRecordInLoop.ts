import { type RuleData, safe } from "../sources.ts";

export default {
  cases: [["r-loops.js", 3]],
  description:
    "No `record.load`, `query.runSuiteQL` or `search.create` inside loops or `forEach`/`each`/`map` callbacks",
  preset: "all",
  sources: [safe()],
} satisfies RuleData;
