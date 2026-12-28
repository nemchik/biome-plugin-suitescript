<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noSensitiveLog`

No entry point request headers, whole `https` response or whole response headers in a `log.*` call.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
log.debug("Request headers", JSON.stringify(context.request.headers));
```

Reported as error: Do not log the request headers: they carry Authorization and Cookie values. Log only the headers you need. (`noSensitiveLog.js`, line 8).

## Rule source

- Tier 1: [OWASP skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/SKILL.md)
- Tier 1: [OWASP skill: logging](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/references/10-logging-monitoring.md)
- Tier 1: [OWASP skill: misconfiguration](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/references/05-security-misconfiguration.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noSensitiveLog"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
