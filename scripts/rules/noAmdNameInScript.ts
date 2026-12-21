import { amd, btonasse, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["minimal-second-define.js", 0],
    ["noAmdNameInScript.js", 1],
    ["noAmdNameInScript-client.js", 1],
    ["define-shapes.js", 0],
    ["bad.js", 0],
    ["good.js", 0],
  ],
  description:
    "A script with `@NScriptType` (server or client) gives its first `define` no module id (NetSuite refuses its script record, verified)",
  preset: "minimal",
  sources: [btonasse("no-amd-name"), amd("no-name")],
  splitFrom: "noAmdName",
  tierZero: ["0016-minimal-reports-only-verified-unrunnable-files"],
  verifications: [
    "amd-module-loading",
    "client-recalc-entry-point",
    "unrunnable-entry-scripts",
  ],
} satisfies RuleData;
