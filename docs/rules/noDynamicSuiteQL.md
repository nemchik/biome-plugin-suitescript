<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noDynamicSuiteQL`

`runSuiteQL` queries use `?` placeholders, not concatenation or template literals.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
query.runSuiteQL({ query: `SELECT id FROM customer WHERE id = ${id}` });
```

Reported as error: Build SuiteQL with ? placeholders and params, not string concatenation. (`r-suiteql.js`, line 4).

## Details

Calls that pass `params`, and text spliced only from same-file `const` strings, are skipped.

## Rule source

- Tier 1: [OWASP skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/SKILL.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noDynamicSuiteQL"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
