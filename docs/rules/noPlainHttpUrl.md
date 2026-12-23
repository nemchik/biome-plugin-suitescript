<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data file in scripts/rules/ (description, details, sources,
  preset, cases) or its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noPlainHttpUrl`

No `http://` URL passed to `https.*` (Oracle: N/https does not allow HTTP).

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
https.get({ url: 'http://example.com', headers: { X_Custom: '1', 'X-Fine': '2' } });
```

Reported as error: N/https does not allow http:// URLs. (`pages-bad.js`, line 7).

## Details

That NetSuite refuses the request is unverified, and Oracle's pages disagree ([C-054](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-054)).

## Rule source

- Tier 3: [Oracle help: N/https](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4418229131.html)

Enable it with `"plugins": ["biome-plugin-suitescript/noPlainHttpUrl"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
