import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-form.js", 1],
    ["matrix-split-calls-user-event.js", 1],
  ],
  description:
    "The `id` of a UI object added to an existing page (`context.form.addField`, ...) starts with `custpage`",
  preset: "recommended",
  sources: [help("N/ui/serverWidget", "section_4321345532")],
  verifications: ["custpage-prefix"],
} satisfies RuleData;
