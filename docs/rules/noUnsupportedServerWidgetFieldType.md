<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noUnsupportedServerWidgetFieldType`

No `DATETIME` in `addField` and no unsupported type in `List.addColumn`.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
form.addField({ id: 'custpage_c', label: 'C', type: serverWidget.FieldType.DATETIME });
```

Reported as error: DATETIME is not supported by addField; use DATETIMETZ. (`r-server.js`, line 31).

## Details

Only a type that the file traces to `N/ui/serverWidget`'s `FieldType` is checked, and not in a call on one of the project's own modules or objects.

## Rule source

- Tier 2: [headintheclouddev `N/ui/serverWidget`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/N/ui/serverWidget.d.ts)
- Tier 3: [Oracle help: serverWidget.FieldType](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4332671056.html)
- Verified: [serverwidget-options](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/serverwidget-options.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noUnsupportedServerWidgetFieldType"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
