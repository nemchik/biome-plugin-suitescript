import { amd, btonasse, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-define-variable.js", 0],
    ["define-shapes.js", 1],
  ],
  description:
    "More dependencies than callback parameters (the extra modules load but are unused)",
  preset: "recommended",
  sources: [btonasse("no-extra-modules"), amd("no-extra-deps")],
} satisfies RuleData;
