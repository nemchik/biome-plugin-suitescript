import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-form.js", 1],
    ["matrix-split-calls-user-event.js", 1],
    ["own-object-no-suitescript.js", 0],
    ["own-object-suitelet.js", 0],
    ["own-object-user-event.js", 2],
  ],
  description:
    "The `id` of a UI object added to an existing page (`context.form.addField`, ...) starts with `custpage`",
  details:
    "Checked in a user event or workflow action script, on the `form` of anything but the project's own modules, helper functions included. A form that `serverWidget.createForm()` makes accepts any id, so other script types are not checked, nor is a library with no `@NScriptType`.",
  preset: "recommended",
  sources: [help("N/ui/serverWidget", "section_4321345532")],
  verifications: ["custpage-prefix"],
} satisfies RuleData;
