<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noCommentOnlyEntryPoints`

No returned entry point whose body holds only comments.

- **Severity:** warn
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
define(["N/record"], (record) => ({ execute() { /* empty */ } }));
```

Reported as warning: Entry point 'execute' is empty: it holds only comments. (`tags-bad.js`, line 5).

## Details

`saveRecord` and `validate*` are `requireClientValidateReturn`'s, and a body with no comment is Biome's `noEmptyBlockStatements`'.

A function set on `exports` or `module.exports` is checked too. That NetSuite reads them is verified for a Suitelet, and `exports` for a scheduled script; for client scripts it is unverified.

## Rule source

- Tier 3: [Oracle help: script architecture](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_0804042112.html)

Enable it with `"plugins": ["biome-plugin-suitescript/noCommentOnlyEntryPoints"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
