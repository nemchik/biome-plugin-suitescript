<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noBlockedResponseHeader`

No header NetSuite blocks on a Suitelet response (`Location`, `Server`, `Date`, ...).

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
context.response.setHeader({ name: 'Location', value: target });
```

Reported as error: A Suitelet cannot set the location header; NetSuite throws SSS_INVALID_HEADER. (`r-server.js`, line 7).

## Details

Checked in SuiteScript only, on anything named like a response, a helper function's parameter included, but not on one of the project's own modules (`own.response`) or objects.

## Rule source

- Tier 3: [Oracle help: N/https](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4418229131.html)
- Verified: [suitelet-hsts-header](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/suitelet-hsts-header.md)
- Verified: [suitelet-blocked-header-control](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/suitelet-blocked-header-control.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noBlockedResponseHeader"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
