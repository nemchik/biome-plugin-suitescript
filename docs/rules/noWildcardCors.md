<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noWildcardCors`

No `Access-Control-Allow-Origin: *` response header.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
context.response.setHeader({ name: 'Access-Control-Allow-Origin', value: '*' });
```

Reported as error: Do not allow every origin with Access-Control-Allow-Origin: *; list the allowed origins. (`r-server.js`, line 3).

## Rule source

- Tier 1: [OWASP skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/SKILL.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noWildcardCors"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
