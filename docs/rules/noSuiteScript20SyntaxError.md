<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data file in scripts/rules/ (description, sources, preset,
  cases) or its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noSuiteScript20SyntaxError`

A server script with `@NScriptType`, tagged `@NApiVersion` 2.0 or 2.x, has none of the ECMAScript 2015+ syntax NetSuite cannot parse under 2.0 (arrow functions, `let`, classes, spread, `??`, ...): NetSuite refuses its script record (verified for each kind).

- **Severity:** error
- **Presets:** minimal, recommended, all

## Example

Flagged when this rule alone is enabled:

```js
function execute(context = {}) {
```

Reported as error: A default parameter is SuiteScript 2.1 syntax, but this script is tagged @NApiVersion 2.x: NetSuite cannot parse it, so it refuses the script record, and a record already on it fails at run time. Change the tag to 2.1. (`noModernSyntaxInSuiteScript20.js`, line 8).

## Rule source

- Tier 0: [ADR 0004](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0004-assume-suitescript-2-1-only.md)
- Tier 1: [upgrade skill (conversion guide)](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/references/conversion-guide.md)
- Tier 3: [Oracle help: Enabling SuiteScript 2.1 at the Account Level](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_157960966997.html)
- Verified: [es2015-syntax-in-2-0-entry](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/es2015-syntax-in-2-0-entry.md)
- Verified: [unrunnable-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/unrunnable-entry-scripts.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noSuiteScript20SyntaxError"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
