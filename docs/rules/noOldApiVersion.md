<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noOldApiVersion`

No `@NApiVersion` 1.0, 2.0 or 2.x: NetSuite removes them in 2028.2; upgrade to 2.1 with Oracle's upgrade skill.

- **Severity:** warn
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
/**
```

Reported as warning: @NApiVersion 2.0 is removed in NetSuite 2028.2; upgrade the script to SuiteScript 2.1 with Oracle's netsuite-suitescript-upgrade agent skill (https://github.com/oracle/netsuite-suitecloud-sdk/tree/master/packages/agent-skills/netsuite-suitescript-upgrade). (`noOldApiVersion.js`, line 1).

## Details

A library's tag does not pick its engine; the entry script's does (verified).

## Rule source

- Tier 0: [ADR 0004](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0004-assume-suitescript-2-1-only.md)
- Tier 0: [ADR 0013](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md)
- Tier 1: [upgrade skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/SKILL.md)
- Tier 3: [Oracle help: Transitioning To SuiteScript 2.1](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_7161922360.html)
- Tier 4: [acdvs `api-version`](https://github.com/acdvs/eslint-plugin-suitescript/blob/master/lib/rules/api-version.ts)
- Tier 4: [btonasse `api-version`](https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/api-version.js)
- Tier 4: [hannasdev `require-explicit-api-version` (overlap)](https://github.com/hannasdev/eslint-plugin-suitescript-compat/blob/919917617728f9bb185daaef93915139ae902beb/packages/eslint-plugin-suitescript-compat/src/rules/require-explicit-api-version.js) (it reports only `2.x`, as an option, and accepts `2.0`; this rule reports 1.0, 2.0 and 2.x)
- Verified: [apiversion-tag-in-library-body](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/apiversion-tag-in-library-body.md)
- Verified: [script-record-api-version](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/script-record-api-version.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noOldApiVersion"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
