import { help, type RuleData, typings } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 1],
    ["matrix-split-calls.js", 1],
    ["https-unknown-header-names.js", 1],
    ["traced-calls.js", 1],
    ["traced-calls-named.js", 1],
    ["traced-calls-untraced.js", 0],
    ["traced-calls-own.js", 0],
    ["traced-calls-node.js", 0],
  ],
  description:
    "No `Authorization` header in `https.requestRestlet`/`requestSuitelet`/`requestSuiteTalkRest`",
  details:
    "Only an `https` that the file traces to `N/https` is checked, not a helper function's parameter of that name.",
  preset: "recommended",
  sources: [
    typings("https"),
    help("https.requestRestlet", "section_159139340774"),
  ],
} satisfies RuleData;
