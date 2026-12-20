<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data file in scripts/rules/ (description, sources, preset,
  cases) or its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `requireEntryPoint`

A client or server script with `@NScriptType` returns at least one entry point of that type from its first `define` (NetSuite refuses the script record otherwise: verified for a client script and a Suitelet, and by ADR 0016 for every server script type). EventSubscriber, custom record action, SPA server and plug-in scripts are not checked: their entry point names, or NetSuite's check of them, are unverified.

- **Severity:** error
- **Presets:** minimal, recommended, all

## Example

Flagged when this rule alone is enabled:

```js
define(["N/record"], (record) => ({ execute() {} }));
```

Reported as error: @NScriptType UserEventScript returns no UserEventScript entry point, so NetSuite refuses the script record; return one of afterSubmit, beforeLoad, beforeSubmit. (`tags-bad.js`, line 5).

## Rule source

- Tier 0: [ADR 0016](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0016-minimal-reports-only-verified-unrunnable-files.md)
- Tier 1: [upgrade skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/references/script-type-changes.md)
- Tier 3: [Oracle help: entry point validation](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/chapter_4527904430.html)
- Tier 3: [Oracle help: validation errors](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4503568059.html)
- Tier 4: [acdvs `entry-points`](https://github.com/acdvs/eslint-plugin-suitescript/blob/master/lib/rules/entry-points.ts)
- Tier 4: [btonasse `entry-points`](https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/entry-points.js)
- Verified: [client-recalc-entry-point](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/client-recalc-entry-point.md)
- Verified: [nscripttype-value-case](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/nscripttype-value-case.md)
- Verified: [unrunnable-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/unrunnable-entry-scripts.md)

Enable it with `"plugins": ["biome-plugin-suitescript/requireEntryPoint"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
