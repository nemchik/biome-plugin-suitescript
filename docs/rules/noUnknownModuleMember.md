<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noUnknownModuleMember`

Only members the type definitions export are read or imported from an `N/` module (`record.loadRecord` is not one).

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
record.loadRecord({});
```

Reported as error: N/record has no export 'loadRecord'. (`r-typings.js`, line 8).

## Details

A misspelled member is `undefined` when the script runs, so this is an error. The type definitions can lag a NetSuite release: a member Oracle added recently can be reported although it exists. Ignore that report with `// biome-ignore lint/plugin: your reason`.

## Rule source

- Tier 2: [headintheclouddev `N/*`](https://github.com/headintheclouddev/typings-suitescript-2.1/tree/47f906986ddf44e251ca91c10fdddeb88bb54a57/N)

Enable it with `"plugins": ["biome-plugin-suitescript/noUnknownModuleMember"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
