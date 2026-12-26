import { help, type RuleData, typings } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 2],
    ["matrix-split-calls-response.js", 1],
    ["options-untraced-no-suitescript.js", 0],
    ["options-untraced-search.js", 0],
    ["options-untraced-alias.js", 0],
    ["options-untraced-values.js", 0],
    ["options-untraced-stub.js", 0],
    ["options-untraced-parameter.js", 0],
    ["options-untraced-redeclared.js", 0],
    ["options-untraced-same-name.js", 0],
    ["requireServerResponseOptions-traced.js", 4],
    ["options-computed-keys.js", 1],
  ],
  description:
    "Required `response.setHeader`/`write`/`writeFile`/... options are present",
  details:
    "Only calls on the `response` of a Suitelet's `onRequest` context, or on a variable that holds only that, are checked. A method of the same name on any other object, such as a helper function's parameter, is not.",
  preset: "recommended",
  sources: [typings("http"), help("ServerResponse", "section_4567652689")],
} satisfies RuleData;
