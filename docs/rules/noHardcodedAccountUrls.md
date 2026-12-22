<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data file in scripts/rules/ (description, details, sources,
  preset, cases) or its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noHardcodedAccountUrls`

No hard-coded account URL (an account domain, `scriptlet.nl`, `restlet.nl`, `media.nl` or a record page): build it with `N/url`.

- **Severity:** warn
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
const portal = "https://ACCOUNT_ID.app.netsuite.com/app/center/card.nl";
```

Reported as warning: Hard-coded NetSuite account domain; it differs between accounts and sandboxes, so build the URL with N/url (resolveScript, resolveRecord or resolveDomain). (`noHardcodedAccountUrls.js`, line 9).

## Rule source

- Tier 1: [SAFE guide, pitfall 102](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/SKILL.md)
- Tier 1: [OWASP skill, environment-specific values](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/references/05-security-misconfiguration.md)
- Tier 1: [upgrade skill, `nlapiResolveURL`](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/references/breaking-changes.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noHardcodedAccountUrls"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
