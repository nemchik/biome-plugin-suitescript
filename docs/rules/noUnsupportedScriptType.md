<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noUnsupportedScriptType`

In a 2.1 file, `@NScriptType` has a value NetSuite accepts: not empty, not unknown and not a plug-in type it refuses for 2.1.

- **Severity:** error
- **Presets:** minimal, recommended, strict

## Example

Flagged when this rule alone is enabled:

```ts
/**
```

Reported as error: NetSuite does not accept @NScriptType 'EmailCapturePlugin' and refuses the file; use a script type from Oracle's SuiteScript 2.1 JSDoc Tags page. (`esm-refused-script-type.ts`, line 2).

## Details

An empty or unknown value is refused on upload, on save and at script record creation.

Four values NetSuite lists for plug-ins it does not support in 2.1 are refused (verified): `EmailCapturePlugin`, `BankStatementParserPlugin` and `PlatformExtensionPlugin` on upload and at SDF deploy, and `BankConnectivityPlugin`, which has no SDF object, on upload with the one feature Oracle says it needs turned on. A legacy plug-in of one of those four types that still works must be updated, replaced or retired.

A plug-in type refused only where its account feature is off, or whose feature is unknown, is not reported.

## Rule source

- Tier 0: [ADR 0004](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0004-assume-suitescript-2-1-only.md)
- Tier 0: [ADR 0016](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0016-minimal-reports-only-verified-unrunnable-files.md)
- Tier 3: [Oracle help: JSDoc tags](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/bridgehead_4387808822.html)
- Tier 3: [Oracle help: validation errors](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4503568059.html)
- Tier 4: [acdvs `script-type`](https://github.com/acdvs/eslint-plugin-suitescript/blob/master/lib/rules/script-type.ts)
- Tier 4: [btonasse `script-type`](https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/script-type.js)
- Verified: [library-load-tags-and-modules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/library-load-tags-and-modules.md)
- Verified: [unrunnable-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/unrunnable-entry-scripts.md)
- Verified: [nscripttype-value-case](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/nscripttype-value-case.md)
- Verified: [sdf-validate-tags](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/sdf-validate-tags.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noUnsupportedScriptType"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
