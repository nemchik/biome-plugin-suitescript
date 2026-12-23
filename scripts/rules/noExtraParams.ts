import { amd, btonasse, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["define-shapes.js", 1],
    ["define-rest-parameter.js", 1],
    ["noExtraParams-used.js", 16],
    ["noExtraParams-unused.js", 0],
    ["noExtraParams-skipped.js", 0],
    ["noExtraParams-types.ts", 3],
    ["define-this-parameter.ts", 1],
  ],
  description:
    "A callback parameter that the module uses but no dependency fills (it is always `undefined`)",
  details:
    "It does not report an extra parameter that nothing uses. Biome's [`noUnusedFunctionParameters`](https://biomejs.dev/linter/rules/no-unused-function-parameters/) does, and `configs/recommended` and `configs/strict` turn it on. If you list only this plugin's presets or rules under `plugins`, turn that rule on yourself, or nothing reports them.",
  preset: "recommended",
  sources: [btonasse("no-extra-modules"), amd("no-extra-params")],
} satisfies RuleData;
