<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data file in scripts/rules/ (description, sources, preset,
  cases) or its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noApiCallInDefine`

A script with `@NScriptType` (server or client), or a library, makes no call NetSuite refuses while its `define` callback runs (a governed call, `search.create`, `runtime.getCurrentUser()`, `runtime.envType`, `format.format`, `log`, `record.Type` in a 2.1 script or any library), outside `try`, conditions, loops, defaults in destructuring and early returns, and outside functions, constructors, getters, setters and class fields without `static`: NetSuite refuses the record of the script, or of any 2.1 script that lists the library as a dependency. Verified for the calls named and for one governed call from each of seven modules (`record.create`, `search.lookupFields`, `query.runSuiteQL`, `https.get`, `file.load`, `config.load`, `currency.exchangeRate`); every other governed call is reported too, since all seven were refused with the same error whichever module, one mechanism that does not depend on the call (ADR 0016, amendment 2026-12-20). A library loaded only lazily, with `require` inside an entry point, runs these calls fine (ADR 0016): suppress the report with `// biome-ignore lint/plugin: loaded lazily`.

- **Severity:** error
- **Presets:** minimal, recommended, all

## Example

Flagged when this rule alone is enabled:

```js
const draft = _record.create({ type: "customer" });
```

Reported as error: _record.create() cannot be used while the define callback runs, so NetSuite refuses the record of a script that lists this library as a dependency; call it from a function. (`noApiCallInDefine-library-swc.js`, line 14).

## Rule source

- Tier 0: [ADR 0004](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0004-assume-suitescript-2-1-only.md)
- Tier 0: [ADR 0016](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0016-minimal-reports-only-verified-unrunnable-files.md)
- Tier 1: [SAFE guide](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/SKILL.md)
- Tier 3: [Oracle help: SuiteScript 2.1 API Governance](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_157072844224.html)
- Verified: [unrunnable-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/unrunnable-entry-scripts.md)
- Verified: [module-scope-record-calls](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/module-scope-record-calls.md)
- Verified: [module-scope-search-call](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/module-scope-search-call.md)
- Verified: [module-scope-calls-lazy-library](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/module-scope-calls-lazy-library.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noApiCallInDefine"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
