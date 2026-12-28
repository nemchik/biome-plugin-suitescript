<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noUnsafeCsp`

No Content-Security-Policy that lets any script run (`'unsafe-inline'`, `'unsafe-eval'`, `*` or a bare scheme for scripts).

- **Severity:** warn
- **Presets:** none (opt-in)
- **Opt-in:** the skill's own SuiteCommerce Advanced template needs `'unsafe-eval'`

## Example

Flagged when this rule alone is enabled:

```js
value: "default-src 'self'; script-src 'self' 'unsafe-inline'",
```

Reported as warning: This Content-Security-Policy lets any script run ('unsafe-inline'); allow scripts by host, nonce or hash instead. (`noUnsafeCsp.js`, line 10).

## Details

The value is read from `script-src`, or from `default-src` without one. With `'strict-dynamic'` and a nonce or hash, only `'unsafe-eval'` is reported.

## Rule source

- Tier 1: [OWASP skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/SKILL.md)
- Tier 1: [OWASP skill: CSP templates](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/references/appendices/appendix-csp-header-templates.md)
- Tier 1: [OWASP skill: client-side security](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/references/09-client-side-security.md)
- Tier 1: [OWASP skill: XSS](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/references/03-xss-output-encoding.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noUnsafeCsp"]`. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
