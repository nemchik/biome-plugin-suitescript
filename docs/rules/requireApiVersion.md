<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `requireApiVersion`

A client script, or a script known only by its entry points or a bad `@NScriptType`, declares `@NApiVersion`, once per JSDoc block.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
define([], () => ({
```

Reported as error: Missing @NApiVersion 2.1 tag: an entry point script must declare its SuiteScript version. (`requireValidApiVersion-client.js`, line 6).

## Details

Reported when the tag is missing in a client script, in a file whose `@NScriptType` is empty or invalid, or in a script whose entry points imply a script type; and when a JSDoc block has a second `@NApiVersion` (SDF and NetSuite use the first, verified).

A server script with `@NScriptType` and a missing tag, and an empty or invalid value in any file, are `requireValidApiVersion`'s.

## Rule source

- Tier 1: [upgrade skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/SKILL.md)
- Tier 3: [Oracle help: JSDoc tags](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/bridgehead_4387808822.html)
- Tier 3: [Oracle help: validation errors](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4503568059.html)
- Tier 4: [acdvs `api-version`](https://github.com/acdvs/eslint-plugin-suitescript/blob/master/lib/rules/api-version.ts)
- Tier 4: [btonasse `api-version`](https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/api-version.js)
- Tier 4: [hannasdev `require-entrypoint-jsdoc` (overlap)](https://github.com/hannasdev/eslint-plugin-suitescript-compat/blob/919917617728f9bb185daaef93915139ae902beb/packages/eslint-plugin-suitescript-compat/src/rules/require-entrypoint-jsdoc.js)
- Verified: [apiversion-invalid-value](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/apiversion-invalid-value.md)
- Verified: [sdf-validate-tags](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/sdf-validate-tags.md)
- Verified: [apiversion-tag-in-library-body](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/apiversion-tag-in-library-body.md)
- Verified: [script-record-api-version](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/script-record-api-version.md)
- Verified: [missing-apiversion-tag](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/missing-apiversion-tag.md)

Enable it with `"plugins": ["biome-plugin-suitescript/requireApiVersion"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
