<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noSubrecordCommit`

No `.commit()` or `.cancel()` on a subrecord of a standard-mode record: it has neither, so the call throws (verified).

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
address.commit();
```

Reported as error: A subrecord of a standard-mode record has no 'commit()' (it throws a TypeError); it is saved with its parent record, so remove the call. (`noSubrecordCommit.js`, line 11).

## Details

A dynamic-mode subrecord has both, so the rule leaves it alone. On a contact's address `commit()` made no difference there: the address was saved with and without it, but a new line only after `commitLine()` on the record (verified; other record types and subrecords were not tested).

## Rule source

- Tier 1: [upgrade skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/references/breaking-changes.md)
- Tier 2: [headintheclouddev `N/record`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/N/record.d.ts)
- Verified: [suitescript-1-methods](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/suitescript-1-methods.md)
- Verified: [address-subrecord-commit](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/address-subrecord-commit.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noSubrecordCommit"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
