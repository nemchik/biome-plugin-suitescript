import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 1],
    ["matrix-split-after-dot.js", 1],
    ["requireOrderByForPagedSuiteQL-const.js", 1],
  ],
  description:
    "A literal `runSuiteQLPaged` query has an `ORDER BY` (Oracle: duplicate or missing results without one; not reproduced in 10 passes)",
  preset: "recommended",
  sources: [help("query.runSuiteQLPaged", "section_157960586441")],
  unconfirmed: ["suiteql-paged-order-by"],
} satisfies RuleData;
