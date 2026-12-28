<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noWrongScriptTypeModules`

No module the script type does not support, such as `N/currentRecord` in a server script or a server-only module in a client script.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
define(['N/currentRecord', 'N/ui/dialog', 'N/record'], (currentRecord, dialog, record) => {
```

Reported as error: N/currentRecord is only supported in client scripts. (`side-server.js`, line 1).

## Details

Oracle's module table marks `N/currentRecord` and `N/ui/dialog` client-only. The declared `@NScriptType` decides the type. A list written in the `define()` call counts whatever the factory is. That NetSuite loads it all the same is verified for a 2.1 Suitelet that lists a missing module, and inferred for the rest ([define-list-any-factory](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/define-list-any-factory.md)).

Oracle says an unsupported module causes an execution error, but these two load with `require()` in a RESTlet, a Suitelet, a Scheduled and a Map/Reduce script (`getInputData`), and in a RESTlet their calls do the wrong thing without an error: `currentRecord.get()` returns `undefined`, and `N/ui/dialog` shows nothing and returns no Promise, with `dialog.confirm()` returning `true` ([C-055](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-055)). Listing one in `define()` was not tested. `N/portlet`, also marked client-only, did not load in the account tested. A 2.1 client script that lists a server-only module in `define()` is refused, except for `N/error`, `N/dataset` and `N/workbook`, which load there, so the reports for these three are false ([client-script-server-modules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/client-script-server-modules.md)). A custom module in a bundle installation script is unverified.

`noUnsupportedModuleInCustomTool` reports `N/llm` and `N/sftp` listed in the `define()` of a custom tool, which was verified to fail ([custom-tool-modules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/custom-tool-modules.md)). This rule reports the two in shapes that were not tested, such as a list held in a variable, a second `define()` or an import a compiler may drop. `N/http` and `N/https` load in a tool and are not reported, although the SAFE guide says they are not supported ([C-053](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-053)). Oracle says their requests are limited to permitted URLs; sending one was not tested. Neither rule reports a module that a tool loads with `require()`. What that does, and what a client-only module does in a tool, is unverified.

## Rule source

- Tier 3: [Oracle help: SuiteScript 2.1 modules](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/chapter_4220488571.html)
- Tier 3: [Oracle help: SuiteScript 2.1 custom tool script type](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_1185045525.html)
- Tier 1: [SAFE guide, pitfall 83](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/SKILL.md) (it also lists `N/http` and `N/https`, which load in a custom tool)
- Verified: [custom-tool-modules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/custom-tool-modules.md)
- Verified: [define-list-any-factory](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/define-list-any-factory.md)
- Tested, not confirmed: [server-promise-members](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-promise-members.md)
- Tested, not confirmed: [server-promise-members-suitelet](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-promise-members-suitelet.md)
- Tested, not confirmed: [server-promise-members-scheduled](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-promise-members-scheduled.md)
- Tested, not confirmed: [server-promise-members-mapreduce](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-promise-members-mapreduce.md)
- Tested, not confirmed: [server-promises-other-modules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-promises-other-modules.md)
- Tested, not confirmed: [server-dialog-calls](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-dialog-calls.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noWrongScriptTypeModules"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
