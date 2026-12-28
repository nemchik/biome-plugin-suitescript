<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noBeforeSubmitRecordReload`

No `record.load`/`submitFields`/`delete` of `context.newRecord.id` inside `beforeSubmit`.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
record.load({ type: context.newRecord.type, id: context.newRecord.id });
```

Reported as error: record.load() on the record being saved is not allowed in beforeSubmit. (`ue.js`, line 3).

## Details

Oracle advises against reloading or editing the record being saved there. That a reload fails with "Record has been changed", as Oracle says, is unverified, and so is what `submitFields` and `delete` do.

## Rule source

- Tier 3: [Oracle help: script architecture](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_0804042112.html)

Enable it with `"plugins": ["biome-plugin-suitescript/noBeforeSubmitRecordReload"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
