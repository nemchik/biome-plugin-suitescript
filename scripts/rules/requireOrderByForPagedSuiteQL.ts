import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 1],
    ["matrix-split-after-dot.js", 1],
    ["requireOrderByForPagedSuiteQL-const.js", 1],
    ["traced-calls.js", 3],
    ["traced-calls-named.js", 3],
    ["traced-calls-untraced.js", 0],
    ["traced-calls-own.js", 0],
  ],
  description:
    "A literal `runSuiteQLPaged` query has an `ORDER BY` (Oracle: duplicate or missing results without one; not reproduced in 10 passes)",
  details:
    "Only `N/query`'s own function is checked: a project's wrapper with the same name may add the `ORDER BY` itself.",
  preset: "recommended",
  sources: [help("query.runSuiteQLPaged", "section_157960586441")],
  unconfirmed: ["suiteql-paged-order-by"],
} satisfies RuleData;
