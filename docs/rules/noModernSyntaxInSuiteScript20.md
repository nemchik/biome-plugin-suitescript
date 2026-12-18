<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noModernSyntaxInSuiteScript20`

No ECMAScript 2015+ syntax (arrow functions, `let`, template literals, destructuring, ...) in a file tagged `@NApiVersion` 2.0 or 2.x: NetSuite cannot create a script record from it, and a record already on it fails at run time (`const` is accepted and not reported, C-026); in a library, the entry script that loads it picks the engine, and the code fails under any 2.0 entry script (verified).

- **Severity:** error
- **Presets:** recommended, all

## Example

Flagged when this rule alone is enabled:

```js
return { find: () => search.lookupFields({ type: 'customer', id: LIMIT, columns: ['entityid'] }) };
```

Reported as error: An arrow function is SuiteScript 2.1 syntax, but this library is tagged @NApiVersion 2.x: a library's tag does not choose its engine, the entry script that loads it does, and this code fails under any 2.0 entry script. Tag it 2.1. (`noOldApiVersion-library.js`, line 7).

## Rule source

- Tier 0: [ADR 0004](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0004-assume-suitescript-2-1-only.md)
- Tier 1: [upgrade skill (conversion guide)](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/references/conversion-guide.md)
- Tier 3: [Oracle help: Enabling SuiteScript 2.1 at the Account Level](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_157960966997.html)
- Verified: [es2015-syntax-in-2-0-entry](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/es2015-syntax-in-2-0-entry.md)
- Verified: [apiversion-tag-in-library-body](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/apiversion-tag-in-library-body.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noModernSyntaxInSuiteScript20"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
