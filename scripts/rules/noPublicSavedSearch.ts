import { type RuleData, safe } from "../sources.ts";

export default {
  cases: [["noPublicSavedSearch.js", 2]],
  description:
    "No saved search made public from a script (`isPublic: true` in `search.create`, or `x.isPublic = true`)",
  preset: {
    optIn:
      "the guide allows a public search once the business approves it, which the code cannot show",
  },
  sources: [safe()],
} satisfies RuleData;
