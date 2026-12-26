import { help, type RuleData, typings } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 3],
    ["matrix-split-calls-response.js", 1],
    ["matrix-split-after-dot.js", 1],
    ["options-untraced-no-suitescript.js", 0],
    ["options-untraced-search.js", 0],
    ["options-untraced-alias.js", 0],
    ["options-untraced-values.js", 0],
    ["options-untraced-stub.js", 0],
    ["options-untraced-parameter.js", 0],
    ["options-untraced-redeclared.js", 0],
    ["options-untraced-same-name.js", 0],
    ["requireServerWidgetOptions-traced.js", 7],
    ["requireServerWidgetOptions-variables.js", 2],
    ["requireServerWidgetOptions-many-values.js", 1],
    ["requireServerWidgetOptions-context.js", 2],
    ["requireServerWidgetOptions-workflow.js", 1],
    ["options-computed-keys.js", 1],
  ],
  description:
    "Required `addField`/`addButton`/`addSublist`/`addColumn`/... options (`id`, `label`, `type`, ...) are present",
  details:
    "Only calls on an object the file traces to `N/ui/serverWidget` are checked: the module, what `createForm()`, `createAssistant()` and `createList()` return, their sublists, the `form` of a `beforeLoad` or `onAction` context, and a variable that holds only one of these. A method of the same name on any other object, such as a helper function's parameter, is not.",
  preset: "recommended",
  sources: [
    typings("ui/serverWidget"),
    help("N/ui/serverWidget", "section_4321345532"),
  ],
  verifications: ["serverwidget-options"],
} satisfies RuleData;
