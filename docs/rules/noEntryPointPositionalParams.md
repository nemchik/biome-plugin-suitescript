<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data file in scripts/rules/ (description, details, sources,
  preset, cases) or its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noEntryPointPositionalParams`

No 1.0-style positional parameters on an entry point (`onRequest(request, response)`): it gets one context object.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
function onRequest(request, response) {
```

Reported as error: Entry point 'onRequest' gets one context object, so 'response' is always undefined: read it from the context (for example context.response). (`noEntryPointPositionalParams.js`, line 10).

## Details

The rest are `undefined` (verified). A function the script also calls itself with a second argument is not reported.

A function set on `exports` or `module.exports` is checked too. That NetSuite reads them is verified for a Suitelet, and `exports` for a scheduled script; for client scripts it is unverified.

## Rule source

- Tier 1: [upgrade skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/references/conversion-guide.md)
- Tier 1: [upgrade skill: script type changes](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/references/script-type-changes.md)
- Verified: [entry-point-positional-params](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/entry-point-positional-params.md)
- Verified: [unrunnable-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/unrunnable-entry-scripts.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noEntryPointPositionalParams"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
