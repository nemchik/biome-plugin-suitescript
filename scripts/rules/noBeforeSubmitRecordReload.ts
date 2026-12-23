import { help, type RuleData } from "../sources.ts";

export default {
  description:
    "No `record.load`/`submitFields`/`delete` of `context.newRecord.id` inside `beforeSubmit`",
  details:
    'Oracle advises against reloading or editing the record being saved there. That a reload fails with "Record has been changed", as Oracle says, is unverified, and so is what `submitFields` and `delete` do.',
  example: "ue.js",
  preset: "recommended",
  sources: [help("script architecture", "subsect_0804042112")],
} satisfies RuleData;
