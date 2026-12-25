import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["pages-bad.js", 1],
    ["matrix-split-calls.js", 1],
    ["https-quoted-keys.js", 2],
    ["https-unknown-header-names.js", 1],
    ["traced-calls.js", 1],
    ["traced-calls-named.js", 1],
    ["traced-calls-untraced.js", 0],
    ["traced-calls-own.js", 0],
    ["traced-calls-node.js", 0],
  ],
  description: "No underscore in a custom `https.*` header name",
  details:
    "Only an `https` that the file traces to `N/https` is checked, not Node's own or a helper function's parameter of that name.",
  example: "pages-bad.js",
  preset: "recommended",
  sources: [help("N/https", "section_4418229131")],
} satisfies RuleData;
