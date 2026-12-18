import { help, type RuleData } from "../sources.ts";

export default {
  description:
    "No `record.load`/`submitFields`/`delete` of `context.newRecord.id` inside `beforeSubmit`",
  example: "ue.js",
  preset: "recommended",
  sources: [help("script architecture", "subsect_0804042112")],
} satisfies RuleData;
