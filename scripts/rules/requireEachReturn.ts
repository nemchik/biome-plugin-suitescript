import { learning, type RuleData, typingsResult, upgrade } from "../sources.ts";

export default {
  cases: [["r-server.js", 3]],
  description:
    "A `.run().each` or `.iterator().each` callback, or its `.each.promise` form, returns a value (`true` to continue)",
  preset: "recommended",
  sources: [upgrade(), learning(), typingsResult("server-promise-apis")],
} satisfies RuleData;
