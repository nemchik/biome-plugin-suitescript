<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noHeaderUnderscores`

No underscore in a custom `https.*` header name.

- **Severity:** warn
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
https.get({ url: 'http://example.com', headers: { X_Custom: '1', 'X-Fine': '2' } });
```

Reported as warning: Header names must not contain underscores. (`pages-bad.js`, line 7).

## Details

Only an `https` that the file traces to `N/https` is checked, not Node's own or a helper function's parameter of that name.

## Rule source

- Tier 3: [Oracle help: N/https](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4418229131.html)

Enable it with `"plugins": ["biome-plugin-suitescript/noHeaderUnderscores"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
