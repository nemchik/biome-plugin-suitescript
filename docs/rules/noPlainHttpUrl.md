<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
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

External calls must use HTTPS. `https.get`, `post` and `request` throw `SSS_INVALID_URL` for an `http://` URL (verified in a RESTlet, [C-054](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-054)). The other methods are unverified. Only an `https` that the file traces to `N/https` is checked, not Node's own or a helper function's parameter of that name.

## Rule source

- Tier 1: [OWASP skill, data in transit](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/references/06-cryptography-data-protection.md)
- Tier 1: [SAFE guide, security and privacy](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/references/05-security-privacy.md)
- Tier 3: [Oracle help: N/https](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4418229131.html)
- Verified: [https-plain-http-url](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/https-plain-http-url.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noPlainHttpUrl"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
