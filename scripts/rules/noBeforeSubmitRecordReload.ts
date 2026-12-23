import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["ue.js", 1],
    ["matrix-this-parameter-es.ts", 1],
    // Missed: an entry point returned under another name.
    ["matrix-renamed-user-event.js", 0],
    // Missed: a call split over lines (#323).
    ["matrix-split-calls-user-event.js", 0],
  ],
  description:
    "No `record.load`/`submitFields`/`delete` of `context.newRecord.id` inside `beforeSubmit`",
  details:
    'Oracle advises against reloading or editing the record being saved there. That a reload fails with "Record has been changed", as Oracle says, is unverified, and so is what `submitFields` and `delete` do.',
  example: "ue.js",
  preset: "recommended",
  sources: [help("script architecture", "subsect_0804042112")],
} satisfies RuleData;
