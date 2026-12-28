<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `requireLogTitle`

`log.debug`, `audit`, `error` and `emergency` need a title that is not empty, `null` or `undefined`.

- **Severity:** warn
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
log.error({ details: 'x' });
```

Reported as warning: A log title is required with 'log.error': without one, the options object becomes the title and the details end up empty. (`bad.js`, line 3).

## Details

What NetSuite stores for a missing or blank title is verified in a Suitelet and, for `log.audit`, in a RESTlet. That other script types do the same is unverified.

## Rule source

- Tier 0: [ADR 0002](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0002-options-are-separate-rules.md)
- Tier 3: [Oracle help: log.debug](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4430385329.html)
- Tier 4: [acdvs `log-args`](https://github.com/acdvs/eslint-plugin-suitescript/blob/master/lib/rules/log-args.ts)
- Tier 4: [btonasse `log-args`](https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/log-args.js)
- Verified: [log-title-length](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/log-title-length.md)
- Verified: [log-blank-title](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/log-blank-title.md)

Enable it with `"plugins": ["biome-plugin-suitescript/requireLogTitle"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
