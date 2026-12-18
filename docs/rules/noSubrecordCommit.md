<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noSubrecordCommit`

No `.commit()` or `.cancel()` on a subrecord of a standard-mode record: it has neither, so the call throws (verified; a dynamic-mode subrecord has both).

- **Severity:** error
- **Presets:** recommended, all

## Example

Flagged when this rule alone is enabled:

```js
address.commit();
```

Reported as error: A subrecord of a standard-mode record has no 'commit()' (it throws a TypeError); it is saved with its parent record, so remove the call. (`noSubrecordCommit.js`, line 11).

## Rule source

- Tier 1: [upgrade skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/references/breaking-changes.md)
- Tier 2: [headintheclouddev `N/record`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/N/record.d.ts)
- Verified: [suitescript-1-methods](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/suitescript-1-methods.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noSubrecordCommit"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
