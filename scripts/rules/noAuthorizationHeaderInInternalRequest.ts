import { help, type RuleData, typings } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 1],
    // Missed: a call split over lines (#323).
    ["matrix-split-calls.js", 0],
  ],
  description:
    "No `Authorization` header in `https.requestRestlet`/`requestSuitelet`/`requestSuiteTalkRest`",
  preset: "recommended",
  sources: [
    typings("https"),
    help("https.requestRestlet", "section_159139340774"),
  ],
} satisfies RuleData;
