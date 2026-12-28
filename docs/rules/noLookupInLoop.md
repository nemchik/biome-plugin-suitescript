<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noLookupInLoop`

No `record.load`, `query.runSuiteQL`, `search.create`, `search.load` or `search.lookupFields` inside loops or `forEach`/`each`/`map` callbacks.

- **Severity:** warn
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
record.load({ type: 'x', id });
```

Reported as warning: record.load() inside a loop; fetch what you need with one search or query instead. (`r-loops.js`, line 4).

## Details

One search or query can replace a loop that only reads. It cannot replace one that loads, changes and saves each record. There, find the records with one search before the loop, change body fields with `record.submitFields()` where it fits (see `noRecordLoadForFieldUpdate`), and consider a Map/Reduce script: the SAFE guide suggests one for large sets of records (1000 or more). NetSuite calls its `map` and `reduce` once per key, so a load directly in one is not reported.

The rule reads which module a name holds from `define`, `require` or `import`, or, in a factory that a UMD wrapper passes to `define`, from the usual name (`record` for `N/record`). A name the file gives to anything else is not reported, nor is a call without its module: `load()` after `const { load } = record` or `import { load } from "N/record"`.

## Rule source

- Tier 1: [SAFE guide](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/SKILL.md)
- Verified: [governance-lookup-fields](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/governance-lookup-fields.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noLookupInLoop"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
