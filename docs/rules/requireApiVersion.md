<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `requireApiVersion`

A script (tagged `@NScriptType`, or with entry points) declares `@NApiVersion` with a valid value, and no JSDoc block has a second `@NApiVersion` (SDF and NetSuite use the first, verified; a file with no tag is read as SuiteScript 1.0 and fails at run, and an invalid value is refused on upload and at script record creation, verified).

- **Severity:** error
- **Presets:** recommended, all

## Example

Flagged when this rule alone is enabled:

```js
define(["N/ui/serverWidget"], (serverWidget) => ({
```

Reported as error: Missing @NApiVersion 2.1 tag: an entry point script must declare its SuiteScript version. (`requireApiVersion.js`, line 5).

## Rule source

- Tier 1: [upgrade skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/SKILL.md)
- Tier 3: [Oracle help: JSDoc tags](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/bridgehead_4387808822.html)
- Tier 3: [Oracle help: validation errors](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4503568059.html)
- Tier 4: [acdvs `api-version`](https://github.com/acdvs/eslint-plugin-suitescript/blob/master/lib/rules/api-version.ts)
- Tier 4: [btonasse `api-version`](https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/api-version.js)
- Verified: [apiversion-invalid-value](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/apiversion-invalid-value.md)
- Verified: [sdf-validate-tags](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/sdf-validate-tags.md)
- Verified: [apiversion-tag-in-library-body](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/apiversion-tag-in-library-body.md)
- Verified: [script-record-api-version](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/script-record-api-version.md)
- Verified: [missing-apiversion-tag](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/missing-apiversion-tag.md)

Enable it with `"plugins": ["biome-plugin-suitescript/requireApiVersion"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
