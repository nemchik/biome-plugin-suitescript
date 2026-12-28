<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noDynamicModulePath`

`require()` takes module names fixed in the source (a string, or a `const` that holds one), not expressions.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
require(['N/' + id], () => {});
```

Reported as error: Pass require() a fixed module name (a string, or a const that holds one), not an expression. (`dynamic-require.js`, line 4).

## Rule source

- Tier 1: [OWASP skill: quick reference](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/quick-reference.md)
- Tier 4: [amd `no-dynamic-require`](https://github.com/acdvs/eslint-plugin-amd/blob/main/lib/rules/no-dynamic-require.ts)

Enable it with `"plugins": ["biome-plugin-suitescript/noDynamicModulePath"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
