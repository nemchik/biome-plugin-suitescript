<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noInsecureCookie`

A literal `Set-Cookie` value has `HttpOnly`, `Secure` and `SameSite`.

- **Severity:** error
- **Presets:** none (opt-in)
- **Opt-in:** only a literal or a call's text is checked, so a cookie built elsewhere is missed and a helper call can be reported

## Example

Flagged when this rule alone is enabled:

```js
context.response.setHeader({ name: 'Set-Cookie', value: 'sid=1' });
```

Reported as error: Set-Cookie needs the HttpOnly, Secure and SameSite attributes. (`r-server.js`, line 5).

## Rule source

- Tier 0: [ADR 0005](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0005-guessing-rules-are-in-no-preset.md)
- Tier 1: [OWASP skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/SKILL.md)
- Verified: [suitelet-set-cookie](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/suitelet-set-cookie.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noInsecureCookie"]`. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
