<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noModernSyntaxInSuiteScript20`

No ECMAScript 2015+ syntax (arrow functions, `let`, template literals, destructuring, ...) in a file tagged `@NApiVersion` 2.0 or 2.x: it fails upload (`const` is not reported, C-026).

- **Severity:** error
- **Presets:** recommended, all

## Example

Flagged when this rule alone is enabled:

```js
function execute(context = {}) {
```

Reported as error: A default parameter is SuiteScript 2.1 syntax: this file is tagged @NApiVersion 2.x, so it fails to upload. Change the tag to 2.1. (`noModernSyntaxInSuiteScript20.js`, line 8).

## Rule source

- Tier 0: [ADR 0004](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0004-assume-suitescript-2-1-only.md)
- Tier 1: [upgrade skill (conversion guide)](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/references/conversion-guide.md)
- Tier 3: [Oracle help: Enabling SuiteScript 2.1 at the Account Level](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_157960966997.html)

Enable it with `"plugins": ["biome-plugin-suitescript/noModernSyntaxInSuiteScript20"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
