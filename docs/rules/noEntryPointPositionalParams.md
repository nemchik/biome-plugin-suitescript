<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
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

The rest are `undefined` (verified). A parameter with a default is not reported, nor is a rest parameter (an empty array), nor a function the script itself may give a second argument: one it calls with two, or uses other than to call it with one argument or to name it for the module (`rows.map(toRow)`, `wrap(doGet)`). That includes a call through `this` or the returned object, and an object given whole to another function (`wrap({ onRequest })`), which may pass more arguments.

A function set on `exports` or `module.exports` is checked too. That NetSuite reads them is verified for a Suitelet, and `exports` for a scheduled script; for client scripts it is unverified.

## Rule source

- Tier 1: [upgrade skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/references/conversion-guide.md)
- Tier 1: [upgrade skill: script type changes](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/references/script-type-changes.md)
- Verified: [entry-point-positional-params](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/entry-point-positional-params.md)
- Verified: [unrunnable-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/unrunnable-entry-scripts.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noEntryPointPositionalParams"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
