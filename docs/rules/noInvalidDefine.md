<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noInvalidDefine`

`define()` has one of the valid AMD shapes (a function or object factory, an optional name and dependency array).

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
define();
```

Reported as error: define() needs a factory. (`define-shapes.js`, line 1).

## Rule source

- Tier 4: [amd `no-invalid-define`](https://github.com/acdvs/eslint-plugin-amd/blob/main/lib/rules/no-invalid-define.ts)

Enable it with `"plugins": ["biome-plugin-suitescript/noInvalidDefine"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
