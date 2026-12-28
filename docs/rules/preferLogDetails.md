<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `preferLogDetails`

`log.debug`, `audit`, `error` and `emergency` get `details`, not only a title (Oracle marks `details` optional).

- **Severity:** warn
- **Presets:** strict
- **Preference rule:** [why it exists and when to leave it off](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0019-preference-rules-say-why-they-exist.md#preferlogdetails)

## Example

Flagged when this rule alone is enabled:

```js
log.debug('only details');
```

Reported as warning: Pass details to 'log.debug', not only a title. (`bad.js`, line 2).

## Rule source

- Tier 0: [ADR 0002](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0002-options-are-separate-rules.md)
- Tier 4: [acdvs `log-args`](https://github.com/acdvs/eslint-plugin-suitescript/blob/master/lib/rules/log-args.ts)
- Tier 4: [btonasse `log-args`](https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/log-args.js)
- Verified: [log-title-length](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/log-title-length.md)

Enable it with `"plugins": ["biome-plugin-suitescript/preferLogDetails"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
