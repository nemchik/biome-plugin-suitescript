<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noOldApiVersion`

No `@NApiVersion` 1.0, 2.0 or 2.x: NetSuite removes them in 2028.2; upgrade to 2.1 with Oracle's upgrade skill (a library's tag does not pick its engine, the entry script's does: verified).

- **Severity:** warn
- **Presets:** recommended, all

## Example

Flagged when this rule alone is enabled:

```js
/**
```

Reported as warning: @NApiVersion 2.0 is removed in NetSuite 2028.2; upgrade the script to SuiteScript 2.1 with Oracle's netsuite-suitescript-upgrade agent skill (https://github.com/oracle/netsuite-suitecloud-sdk/tree/master/packages/agent-skills/netsuite-suitescript-upgrade). (`noOldApiVersion.js`, line 1).

## Rule source

- Tier 0: [ADR 0004](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0004-assume-suitescript-2-1-only.md)
- Tier 0: [ADR 0013](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md)
- Tier 1: [upgrade skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/SKILL.md)
- Tier 3: [Oracle help: Transitioning To SuiteScript 2.1](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_7161922360.html)
- Tier 4: [acdvs `api-version`](https://github.com/acdvs/eslint-plugin-suitescript/blob/master/lib/rules/api-version.ts)
- Tier 4: [btonasse `api-version`](https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/api-version.js)
- Verified: [apiversion-tag-in-library-body](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/apiversion-tag-in-library-body.md)
- Verified: [script-record-api-version](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/script-record-api-version.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noOldApiVersion"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
