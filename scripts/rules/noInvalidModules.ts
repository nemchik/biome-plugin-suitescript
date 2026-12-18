import { acdvs, btonasse, type RuleData, typings } from "../sources.ts";

export default {
  cases: [
    ["noInvalidModules-types.js", 4],
    ["noInvalidModules-types.ts", 0],
  ],
  description:
    "Unknown `N/...` modules, and a runtime load of `N/types`, which exists only in the type definitions (verified: it throws MODULE_DOES_NOT_EXIST)",
  example: "bad.js",
  preset: "minimal",
  sources: [
    typings("types"),
    acdvs("no-invalid-modules"),
    btonasse("no-invalid-modules"),
  ],
  verifications: ["n-types-load"],
} satisfies RuleData;
