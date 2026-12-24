import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["ue.js", 1],
    ["matrix-this-parameter-es.ts", 1],
    // An entry point returned, exported or set on `exports` under another name.
    ["entry-point-other-name-es.js", 1],
    ["entry-point-other-name-unreadable.js", 1],
    ["entry-point-other-name-chained.js", 1],
    ["entry-point-own-name-dispatch-ue.js", 1],
    ["matrix-renamed-user-event.js", 1],
    ["matrix-split-calls-user-event.js", 1],
    ["entry-point-class-members-ue.js", 1],
  ],
  description:
    "No `record.load`/`submitFields`/`delete` of `context.newRecord.id` inside `beforeSubmit`",
  details:
    'Oracle advises against reloading or editing the record being saved there. That a reload fails with "Record has been changed", as Oracle says, is unverified, and so is what `submitFields` and `delete` do.',
  example: "ue.js",
  preset: "recommended",
  sources: [help("script architecture", "subsect_0804042112")],
} satisfies RuleData;
