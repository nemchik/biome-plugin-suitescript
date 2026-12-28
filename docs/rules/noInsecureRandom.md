<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noInsecureRandom`

No `Math.random()` or timestamp for a token, id or secret; use `N/crypto/random`.

- **Severity:** error
- **Presets:** none (opt-in)
- **Opt-in:** it guesses intent from names and string use, and `Math.random()` has legitimate uses (the SAFE guide samples with it)

## Example

Flagged when this rule alone is enabled:

```js
return Math.random().toString(36).substring(2);
```

Reported as error: Math.random() is predictable; generate tokens, ids and secrets with N/crypto/random (generateUUID, generateBytes or generateInt). (`noInsecureRandom.js`, line 8).

## Details

`Math.random()` is reported when it is turned into a string or stored under such a name, and a timestamp (`Date.now()`) when it is made into or stored as a token, nonce or secret.

## Rule source

- Tier 1: [OWASP skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/SKILL.md)
- Tier 1: [OWASP skill: cryptography](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/references/06-cryptography-data-protection.md)
- Tier 1: [SAFE guide: security](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/references/05-security-privacy.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noInsecureRandom"]`. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
