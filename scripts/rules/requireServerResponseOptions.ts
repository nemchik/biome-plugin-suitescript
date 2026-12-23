import { help, type RuleData, typings } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 2],
    ["matrix-split-calls-response.js", 1],
  ],
  description:
    "Required `response.setHeader`/`write`/`writeFile`/... options are present",
  preset: "recommended",
  sources: [typings("http"), help("ServerResponse", "section_4567652689")],
} satisfies RuleData;
