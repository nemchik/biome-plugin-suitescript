<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noUnsafeCsp`

No Content-Security-Policy that lets any script run (`'unsafe-inline'`, `'unsafe-eval'`, `*` or a bare scheme in `script-src`, or in `default-src` without one).

- **Severity:** warn
- **Presets:** none (opt-in)
- **Opt-in:** the skill's own SuiteCommerce Advanced template needs `'unsafe-eval'`

## Example

Flagged when this rule alone is enabled:

```js
value: "default-src 'self'; script-src 'self' 'unsafe-inline'",
```

Reported as warning: This Content-Security-Policy lets any script run ('unsafe-inline'); allow scripts by host, nonce or hash instead. (`noUnsafeCsp.js`, line 10).

## Rule source

- Tier 1: [OWASP skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/SKILL.md)
- Tier 1: [OWASP skill: CSP templates](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/references/appendices/appendix-csp-header-templates.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noUnsafeCsp"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
