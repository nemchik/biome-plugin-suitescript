<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noSubrecordCommit`

No `.commit()` or `.cancel()` on a subrecord (2.1 saves it with the parent record).

- **Severity:** error
- **Presets:** recommended, all

## Example

Flagged when this rule alone is enabled:

```js
address.commit();
```

Reported as error: A SuiteScript 2.1 subrecord has no 'commit()'; it is saved with its parent record, so remove the call. (`noSubrecordCommit.js`, line 11).

## Rule source

- Tier 1: [upgrade skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/references/breaking-changes.md)
- Tier 2: [headintheclouddev `N/record`](https://github.com/headintheclouddev/typings-suitescript-2.0/blob/master/N/record.d.ts)

Enable it with `"plugins": ["biome-plugin-suitescript/noSubrecordCommit"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
