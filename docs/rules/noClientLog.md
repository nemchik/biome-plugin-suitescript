<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noClientLog`

`log.*` is ignored in client scripts attached to a form (verified); use `console`.

- **Severity:** error
- **Presets:** none (opt-in)
- **Opt-in:** it guesses: it cannot tell a form-level deployment, where `log.*` is ignored, from a record-level one, where it works

## Example

Flagged when this rule alone is enabled:

```js
log.debug('title', 'details');
```

Reported as error: log.debug() is ignored in client scripts attached to a form; use console. (`client-validate.js`, line 3).

## Rule source

- Tier 0: [ADR 0005](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0005-guessing-rules-are-in-no-preset.md)
- Tier 3: [Oracle help: N/log](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4574548135.html)
- Verified: [client-log-form-level](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/client-log-form-level.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noClientLog"]`. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
