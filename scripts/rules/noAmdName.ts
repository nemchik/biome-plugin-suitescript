import { amd, btonasse, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["minimal-second-define.js", 1],
    ["define-shapes.js", 2],
    ["bad.js", 1],
    ["noAmdNameInScript-client.js", 1],
    ["noAmdNameInScript.js", 0],
  ],
  description:
    "No module id as the first `define` argument in a library or a client script (a server script with `@NScriptType` is `noAmdNameInScript`'s)",
  example: "define-shapes.js",
  preset: "recommended",
  sources: [btonasse("no-amd-name"), amd("no-name")],
  verifications: ["amd-module-loading"],
} satisfies RuleData;
