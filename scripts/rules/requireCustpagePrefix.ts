import { help, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-form.js", 1],
    ["matrix-split-calls-user-event.js", 1],
    ["own-object-no-suitescript.js", 0],
    ["own-object-suitelet.js", 0],
    ["own-object-user-event.js", 2],
    ["own-object-empty-tag.js", 1],
    ["requireCustpagePrefix-library.js", 1],
    ["requireCustpagePrefix-amd-library.js", 3],
    ["requireCustpagePrefix-invalid-tag.js", 1],
    ["requireCustpagePrefix-user-event-helper.js", 1],
    ["requireCustpagePrefix-suitelet-helper.js", 0],
    ["requireCustpagePrefix-mixed.js", 1],
    ["requireCustpagePrefix-node.js", 0],
    // The example of #402.
    ["matrix-suitescript-define-named.js", 1],
  ],
  description:
    "The `id` of a UI object added to an existing page (`context.form.addField`, ...) starts with `custpage`",
  details:
    "Checked in a user event or workflow action script, and in SuiteScript of no known script type, such as a library: the form a helper function gets may be an existing page's. Not checked in any other script type, on the project's own modules, or, in a library, on a form that `serverWidget.createForm()` visibly makes (`const page = { form: serverWidget.createForm({ title }) }`): such a form accepts any id.",
  preset: "recommended",
  sources: [help("N/ui/serverWidget", "section_4321345532")],
  verifications: ["custpage-prefix"],
} satisfies RuleData;
