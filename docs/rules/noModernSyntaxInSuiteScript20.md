<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noModernSyntaxInSuiteScript20`

No ECMAScript 2015+ syntax (arrow functions, `let`, template literals, shorthand properties, ...) in a file tagged `@NApiVersion` 2.0 or 2.x.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
/** @NApiVersion 2.x */
```

Reported as error: This library is tagged @NApiVersion 2.x but has SuiteScript 2.1 syntax in 7 places, the first on line 7: a let declaration (2), an arrow function (2), a template literal (1), the ?? operator (1), a shorthand property (1). A library's tag does not choose its engine, the entry script that loads it does, and this code fails under any 2.0 entry script. Tag it 2.1. (`noModernSyntaxInSuiteScript20-library.js`, line 4).

## Details

A library gets one report, on the JSDoc block with its `@NApiVersion` tag: it counts what was found and gives the first line. A script gets one report for each construct.

In a library, the entry script that loads it picks the engine, and the code fails under any 2.0 entry script. `import()` and `import.meta` fail when they run.

`const` is accepted and not reported (C-026), and destructuring written in full runs (verified). Rest and default values in some destructuring patterns are unverified.

What NetSuite cannot parse in a script with `@NScriptType` is `noSuiteScript20SyntaxError`'s.

A TypeScript or ES module source (a top-level `import` or `export`) is skipped: its build decides the syntax NetSuite reads (ADR 0017).

## Rule source

- Tier 0: [ADR 0004](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0004-assume-suitescript-2-1-only.md)
- Tier 1: [upgrade skill (conversion guide)](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/references/conversion-guide.md)
- Tier 3: [Oracle help: Enabling SuiteScript 2.1 at the Account Level](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_157960966997.html)
- Tier 4: [hannasdev `no-2-1-syntax-in-2-0` (overlap)](https://github.com/hannasdev/eslint-plugin-suitescript-compat/blob/919917617728f9bb185daaef93915139ae902beb/packages/eslint-plugin-suitescript-compat/src/rules/no-2-1-syntax-in-2-0.js) (it reports all destructuring; this rule reports only the shorthand `{ a }` and rest elements and default values, refused under 2.0 in a declaration's array pattern and unverified in other patterns, and not array destructuring or object destructuring written in full, which unrunnable-entry-scripts showed NetSuite runs under 2.0)
- Verified: [es2015-syntax-in-2-0-entry](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/es2015-syntax-in-2-0-entry.md)
- Verified: [unrunnable-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/unrunnable-entry-scripts.md)
- Verified: [apiversion-tag-in-library-body](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/apiversion-tag-in-library-body.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noModernSyntaxInSuiteScript20"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
