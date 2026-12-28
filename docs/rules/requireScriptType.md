<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `requireScriptType`

`@NScriptType` has a valid value, appears once in its block, and is declared by a script whose entry points imply a type.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
define(["exports", "N/record"], (exports, record) => {
```

Reported as error: Missing @NScriptType tag; the returned entry points imply Suitelet. (`exports-untagged-script.js`, line 4).

## Details

NetSuite refuses the script record without one (verified). SDF reads the first of two in a block.

Any letter case is valid, and so is a script type confirmed to exist, even one that needs an account feature. A value NetSuite refuses in a 2.1 file is `noUnsupportedScriptType`'s.

## Rule source

- Tier 1: [upgrade skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/SKILL.md)
- Tier 3: [Oracle help: JSDoc tags](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/bridgehead_4387808822.html)
- Tier 3: [Oracle help: Anatomy of a Script](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510274310.html)
- Tier 3: [Oracle help: validation errors](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4503568059.html)
- Tier 4: [acdvs `script-type`](https://github.com/acdvs/eslint-plugin-suitescript/blob/master/lib/rules/script-type.ts)
- Tier 4: [btonasse `script-type`](https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/script-type.js)
- Tier 4: [hannasdev `require-entrypoint-jsdoc` (overlap)](https://github.com/hannasdev/eslint-plugin-suitescript-compat/blob/919917617728f9bb185daaef93915139ae902beb/packages/eslint-plugin-suitescript-compat/src/rules/require-entrypoint-jsdoc.js)
- Verified: [sdf-validate-tags](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/sdf-validate-tags.md)
- Verified: [nscripttype-value-case](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/nscripttype-value-case.md)
- Verified: [spa-client-script-type](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/spa-client-script-type.md)
- Verified: [custom-gl-plugin-21](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/custom-gl-plugin-21.md)
- Verified: [missing-scripttype-tag](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/missing-scripttype-tag.md)

Enable it with `"plugins": ["biome-plugin-suitescript/requireScriptType"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
