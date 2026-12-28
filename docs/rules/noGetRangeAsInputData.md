<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noGetRangeAsInputData`

`getInputData` returns the search object, not `getRange()` results.

- **Severity:** warn
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
return rows;
```

Reported as warning: Return the search object from getInputData instead of its results. (`mr-search.js`, line 4).

## Details

Oracle says a search run in `getInputData` is more likely to time out than one NetSuite runs from the search object. That is unverified. A `getRange()` of one of the project's own modules or objects is not reported.

## Rule source

- Tier 3: [Oracle help: map/reduce best practices](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_0801064715.html)

Enable it with `"plugins": ["biome-plugin-suitescript/noGetRangeAsInputData"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
