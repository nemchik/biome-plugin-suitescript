<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noWeakHash`

No MD5 or SHA-1 in `crypto.createHash` or `createHmac`, and no SHA-1 in `certificate.createSigner`: each throws.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
crypto.createHash({ algorithm: crypto.HashAlg.MD5 });
```

Reported as error: crypto.createHash() rejects MD5 at runtime (HASHING_ALGORITHM_IS_NO_LONGER_VALID); use SHA256 or SHA512. (`r-server.js`, line 13).

## Details

The error is `HASHING_ALGORITHM_IS_NO_LONGER_VALID`, which the signer throws at `sign()`. The algorithm is read from the enum member or a string.

## Rule source

- Tier 0: [ADR 0005](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0005-guessing-rules-are-in-no-preset.md)
- Tier 0: [ADR 0013](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md)
- Tier 1: [OWASP skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/SKILL.md)
- Verified: [crypto-hashalg](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/crypto-hashalg.md)
- Verified: [crypto-hmac-algorithms](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/crypto-hmac-algorithms.md)
- Verified: [crypto-api-secret](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/crypto-api-secret.md)
- Verified: [https-securestring-hash](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/https-securestring-hash.md)
- Verified: [certificate-signing](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/certificate-signing.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noWeakHash"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
