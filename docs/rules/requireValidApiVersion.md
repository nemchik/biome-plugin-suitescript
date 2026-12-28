<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `requireValidApiVersion`

A server script with `@NScriptType` declares `@NApiVersion`, and no file gives the tag an empty or invalid value (NetSuite refuses each, verified).

- **Severity:** error
- **Presets:** minimal, recommended, strict

## Example

Flagged when this rule alone is enabled:

```ts
/**
```

Reported as error: Invalid @NApiVersion value '3.0', so NetSuite refuses the file; use @NApiVersion 2.1. (`esm-invalid-api-version.ts`, line 2).

## Rule source

- Tier 0: [ADR 0016](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0016-minimal-reports-only-verified-unrunnable-files.md)
- Tier 1: [upgrade skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/SKILL.md)
- Tier 3: [Oracle help: JSDoc tags](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/bridgehead_4387808822.html)
- Tier 3: [Oracle help: validation errors](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4503568059.html)
- Tier 4: [acdvs `api-version`](https://github.com/acdvs/eslint-plugin-suitescript/blob/master/lib/rules/api-version.ts)
- Tier 4: [btonasse `api-version`](https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/api-version.js)
- Tier 4: [hannasdev `require-entrypoint-jsdoc` (overlap)](https://github.com/hannasdev/eslint-plugin-suitescript-compat/blob/919917617728f9bb185daaef93915139ae902beb/packages/eslint-plugin-suitescript-compat/src/rules/require-entrypoint-jsdoc.js)
- Verified: [missing-apiversion-tag](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/missing-apiversion-tag.md)
- Verified: [apiversion-invalid-value](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/apiversion-invalid-value.md)
- Verified: [apiversion-tag-in-library-body](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/apiversion-tag-in-library-body.md)
- Verified: [library-load-tags-and-modules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/library-load-tags-and-modules.md)
- Verified: [unrunnable-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/unrunnable-entry-scripts.md)

Enable it with `"plugins": ["biome-plugin-suitescript/requireValidApiVersion"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
