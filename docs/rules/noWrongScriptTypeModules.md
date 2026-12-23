<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data file in scripts/rules/ (description, details, sources,
  preset, cases) or its fixtures in test/fixtures/, then run `npm run build`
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

Oracle's module table marks `N/currentRecord` and `N/ui/dialog` client-only. The declared `@NScriptType` decides the type.

Oracle says an unsupported module causes an execution error, but these two load with `require()` in a RESTlet, a Suitelet, a Scheduled and a Map/Reduce script (`getInputData`), and in a RESTlet their calls do the wrong thing without an error: `currentRecord.get()` returns `undefined`, and `N/ui/dialog` shows nothing and returns no Promise, with `dialog.confirm()` returning `true` ([C-055](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-055)). Listing one in `define()` was not tested. `N/portlet`, also marked client-only, did not load in the account tested. What a server-only module does in a client script is unverified, and so are the modules reported in a custom tool or a bundle installation script. For `N/http` and `N/https` in a custom tool, Oracle's pages and its SAFE guide disagree ([C-053](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-053)).

## Rule source

- Tier 3: [Oracle help: SuiteScript 2.1 modules](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/chapter_4220488571.html)
- Tier 1: [SAFE guide, pitfall 83](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/SKILL.md)
- Tested, not confirmed: [server-promise-members](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-promise-members.md)
- Tested, not confirmed: [server-promise-members-suitelet](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-promise-members-suitelet.md)
- Tested, not confirmed: [server-promise-members-scheduled](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-promise-members-scheduled.md)
- Tested, not confirmed: [server-promise-members-mapreduce](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-promise-members-mapreduce.md)
- Tested, not confirmed: [server-promises-other-modules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-promises-other-modules.md)
- Tested, not confirmed: [server-dialog-calls](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-dialog-calls.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noWrongScriptTypeModules"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
