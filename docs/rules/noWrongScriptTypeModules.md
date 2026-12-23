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

`N/currentRecord` and `N/ui/dialog` are client-only. The declared `@NScriptType` decides the type.

## Rule source

- Tier 3: [Oracle help: SuiteScript 2.1 modules](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/chapter_4220488571.html)

Enable it with `"plugins": ["biome-plugin-suitescript/noWrongScriptTypeModules"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
