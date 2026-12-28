<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noStringCryptoKey`

No string `key` (a literal, `encode.convert()` or a `+` with a string) for `crypto.createCipher`, `createDecipher` or `createHmac`; use a `SecretKey`.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
key: "SuperSecretKey2024!",
```

Reported as error: Pass createCipher() a crypto.SecretKey from crypto.createSecretKey(), not a string: a key in the source is no secret. (`noStringCryptoKey.js`, line 12).

## Rule source

- Tier 1: [OWASP skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/SKILL.md)
- Tier 1: [OWASP skill: cryptography](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/references/06-cryptography-data-protection.md)
- Tier 2: [headintheclouddev `N/crypto`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/N/crypto.d.ts)
- Verified: [crypto-hmac-algorithms](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/crypto-hmac-algorithms.md)
- Verified: [crypto-api-secret](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/crypto-api-secret.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noStringCryptoKey"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
