import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["requireDefineInScript.js", 1],
    ["requireDefineInScript-client.js", 1],
    ["require-only.js", 0],
    ["good.js", 0],
  ],
  description:
    "A script with `@NScriptType` (server or client) uses `define()`, not a top-level `require([...], cb)` (NetSuite refuses its script record, verified)",
  preset: "minimal",
  sources: [help("invalid script example", "section_4527901694")],
  verifications: ["unrunnable-entry-scripts"],
} satisfies RuleData;
