<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noInvalidJsonLiteral`

A literal passed to `JSON.parse` is valid JSON (SuiteScript 2.1 throws on a trailing comma that 2.0 accepted).

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
JSON.parse('{"mykey" : 1, }');
```

Reported as error: This string is not valid JSON, so JSON.parse() throws in SuiteScript 2.1 (2.0 accepted trailing commas); fix the JSON. (`noInvalidJsonLiteral.js`, line 3).

## Rule source

- Tier 3: [Oracle help: Invalid JSON Parsing](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_158755281853.html)
- Verified: [json-parse-invalid](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/json-parse-invalid.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noInvalidJsonLiteral"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
