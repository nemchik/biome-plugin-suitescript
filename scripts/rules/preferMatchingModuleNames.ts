import { acdvs, btonasse, type RuleData } from "../sources.ts";

export default {
  description:
    "Conventional identifier per `N/` module (`N/record` -> `record`)",
  example: "bad.js",
  preset: "all",
  sources: [acdvs("module-vars"), btonasse("module-vars")],
} satisfies RuleData;
