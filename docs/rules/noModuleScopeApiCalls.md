<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noModuleScopeApiCalls`

No `N/` API call that costs governance units while `define` runs: it fails there, so call it from an entry point.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```ts
record.create({ type: 'salesorder' });
```

Reported as error: record.create() costs governance units, which a script does not have at module scope; call it from an entry point. (`esm-tagged-guarded.ts`, line 11).

## Details

Verified for `record.create`, `record.load` and a search's `getRange` in a RESTlet, and for seven governed calls from seven modules at a Suitelet's script record creation (`record.create` also at a client script's and, from a library, a scheduled script's). Other calls and script types are unverified.

An uncaught, unconditional one in a script with `@NScriptType` or in a library is `noRefusedModuleScopeCalls`', unless the callback is `async` or a generator (unverified).

## Rule source

- Tier 1: [SAFE guide](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/SKILL.md)
- Tier 3: [Oracle help: SuiteScript 2.1 API Governance](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_157072844224.html)
- Verified: [module-scope-record-calls](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/module-scope-record-calls.md)
- Verified: [module-scope-search-call](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/module-scope-search-call.md)
- Verified: [module-scope-runtime-calls](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/module-scope-runtime-calls.md)
- Verified: [module-scope-calls-lazy-library](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/module-scope-calls-lazy-library.md)
- Verified: [unrunnable-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/unrunnable-entry-scripts.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noModuleScopeApiCalls"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
