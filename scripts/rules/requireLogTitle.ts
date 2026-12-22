import { acdvs, btonasse, help, type RuleData } from "../sources.ts";

export default {
  description: "`log.debug/audit/error/emergency({...})` needs `title`",
  example: "bad.js",
  preset: "all",
  sources: [
    help("log.debug", "section_4430385329"),
    acdvs("log-args"),
    btonasse("log-args"),
  ],
  tierZero: ["0002-options-are-separate-rules"],
} satisfies RuleData;
