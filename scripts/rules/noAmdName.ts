import { amd, btonasse, type RuleData } from "../sources.ts";

export default {
  description: "No module id as the first `define` argument (fixable)",
  example: "define-shapes.js",
  preset: "recommended",
  sources: [btonasse("no-amd-name"), amd("no-name")],
} satisfies RuleData;
