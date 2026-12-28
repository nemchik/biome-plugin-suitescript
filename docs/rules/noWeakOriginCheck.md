<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noWeakOriginCheck`

No `message` listener that reads the event without a strict check of its `origin`.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
if (event.origin.includes("company.com")) process(event.data);
```

Reported as error: A substring check accepts https://evil-company.com: compare the message origin with === against the allowed origins. (`noWeakOriginCheck.js`, line 13).

## Details

A listener with no check is reported, and so is an `includes`/`indexOf`, unanchored or loose regex check of the `origin`.

## Rule source

- Tier 1: [OWASP skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/SKILL.md)
- Tier 1: [OWASP skill: client-side](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/references/09-client-side-security.md)
- Tier 1: [OWASP skill: quick reference](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/quick-reference.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noWeakOriginCheck"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
