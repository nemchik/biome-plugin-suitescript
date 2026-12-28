<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noUntaggedSuiteScript1`

No untagged SuiteScript 1.0 file: upgrade it to 2.1 with Oracle's upgrade skill.

- **Severity:** warn
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
var rec = nlapiGetNewRecord();
```

Reported as warning: This untagged file uses 'nlapiGetNewRecord' with no define(), require() or import: it is a SuiteScript 1.0 script, removed in NetSuite 2028.2. Upgrade it to SuiteScript 2.1 with Oracle's netsuite-suitescript-upgrade agent skill (https://github.com/oracle/netsuite-suitecloud-sdk/tree/master/packages/agent-skills/netsuite-suitescript-upgrade). (`noUntaggedSuiteScript1.js`, line 3).

## Details

Such a file calls `nlapi*`/`nlobj*` and has no `@NApiVersion`, `define`, `require` or `import`.

## Rule source

- Tier 0: [ADR 0004](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0004-assume-suitescript-2-1-only.md)
- Tier 0: [ADR 0013](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md)
- Tier 1: [upgrade skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/SKILL.md)
- Tier 3: [Oracle help: Transitioning To SuiteScript 2.1](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_7161922360.html)

Enable it with `"plugins": ["biome-plugin-suitescript/noUntaggedSuiteScript1"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
