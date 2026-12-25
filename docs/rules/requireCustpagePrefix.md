<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data file in scripts/rules/ (description, details, sources,
  preset, cases) or its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `requireCustpagePrefix`

The `id` of a UI object added to an existing page (`context.form.addField`, ...) starts with `custpage`.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
context.form.addField({ id: 'name', label: 'Name', type: 'text' });
```

Reported as error: The id of a UI object added to an existing page must start with 'custpage'. (`r-form.js`, line 3).

## Details

Checked in a user event or workflow action script, on the `form` of anything but the project's own modules, helper functions included. A form that `serverWidget.createForm()` makes accepts any id, so other script types are not checked, nor is a library with no `@NScriptType`.

## Rule source

- Tier 3: [Oracle help: N/ui/serverWidget](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4321345532.html)
- Verified: [custpage-prefix](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/custpage-prefix.md)

Enable it with `"plugins": ["biome-plugin-suitescript/requireCustpagePrefix"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
