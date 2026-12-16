<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noWeakOriginCheck`

No `includes`/`indexOf` or unanchored regex check of a `message` event's `origin`.

- **Severity:** error
- **Presets:** recommended, all

## Example

Flagged when this rule alone is enabled:

```js
if (event.origin.includes("company.com")) process(event.data);
```

Reported as error: A substring check accepts https://evil-company.com: compare the message origin with === against the allowed origins. (`noWeakOriginCheck.js`, line 13).

## Rule source

- Tier 1: [OWASP skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/SKILL.md)
- Tier 1: [OWASP skill: client-side](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/references/09-client-side-security.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noWeakOriginCheck"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
