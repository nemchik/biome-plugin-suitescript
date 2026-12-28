<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noSuiteScript20SyntaxError`

A 2.0 or 2.x script with `@NScriptType` has no syntax NetSuite can't parse under 2.0 (arrow functions, `let`, classes, spread, `??`, ...).

- **Severity:** error
- **Presets:** minimal, recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
var K = class {};
```

Reported as error: A class is SuiteScript 2.1 syntax, but this script is tagged @NApiVersion 2.0: NetSuite cannot parse it, so it refuses the script record, and a record already on it fails at run time under SuiteScript 2.0. Change the tag to 2.1. (`noSuiteScript20SyntaxError-more.js`, line 9).

## Details

The syntax is ECMAScript 2015 and later, shorthand `{ a }` included, and NetSuite refuses the script record.

Verified for each kind, one at a time, in a 2.0 server script, and for an arrow function in a client script. Under 2.x it is verified for an arrow function and `let`; the other kinds are counted since NetSuite reads a 2.x file with the same parser (ADR 0016's one-mechanism amendment).

A TypeScript or ES module source (a top-level `import` or `export`) is skipped: its build decides the syntax NetSuite reads (ADR 0017). `noOldApiVersion` still reports its tag.

## Rule source

- Tier 0: [ADR 0004](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0004-assume-suitescript-2-1-only.md)
- Tier 0: [ADR 0016](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0016-minimal-reports-only-verified-unrunnable-files.md)
- Tier 1: [upgrade skill (conversion guide)](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/references/conversion-guide.md)
- Tier 3: [Oracle help: Enabling SuiteScript 2.1 at the Account Level](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_157960966997.html)
- Tier 4: [hannasdev `no-2-1-syntax-in-2-0` (overlap)](https://github.com/hannasdev/eslint-plugin-suitescript-compat/blob/919917617728f9bb185daaef93915139ae902beb/packages/eslint-plugin-suitescript-compat/src/rules/no-2-1-syntax-in-2-0.js) (it reports all destructuring; this rule reports only the shorthand `{ a }` and a rest element or default value in a declaration's array pattern, which unrunnable-entry-scripts showed NetSuite refuses under 2.0, and not array destructuring or object destructuring written in full, which it runs)
- Verified: [es2015-syntax-in-2-0-entry](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/es2015-syntax-in-2-0-entry.md)
- Verified: [unrunnable-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/unrunnable-entry-scripts.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noSuiteScript20SyntaxError"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
