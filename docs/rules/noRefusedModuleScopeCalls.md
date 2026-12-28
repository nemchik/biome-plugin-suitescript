<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noRefusedModuleScopeCalls`

No call that NetSuite refuses while `define` runs (`record.load`, `search.create`, `log.debug`, ...) in a script with `@NScriptType` or a library.

- **Severity:** error
- **Presets:** minimal, recommended, strict

## Example

Flagged when this rule alone is enabled:

```ts
lookupFields({ type: 'customer', id: 1, columns: ['email'] });
```

Reported as error: lookupFields() from N/search cannot be used at module scope, which the build puts in the define callback, so NetSuite refuses to create the script record; call it from an entry point. (`esm-static-block.ts`, line 10).

## Details

The calls are every governed call, `search.create`, `runtime.getCurrentUser()`, `runtime.envType`, `format.format`, `cache.getCache()`, `log`, and, in a 2.1 script or any library, `record.Type` and `runtime.getCurrentScript().getParameter()` (chained, or through a `const` of the same callback). NetSuite refuses to create the record of the script (server or client), or of any 2.1 script that lists the library as a dependency.

Only calls that always run are reported. A call inside `try`, a condition, a loop, a `with` or a default in destructuring, in the arguments or a computed key after an optional chain (`x?.on(...)`), on the right of `??=`, `||=` or `&&=`, or after an early `return`, `throw` or labelled `break`, is not. Nor is one in an `async` or generator callback, where NetSuite's behavior is unverified. Neither is one inside a function, constructor, getter, setter or class field without `static`.

Verified for the calls named and for one governed call from each of seven modules (`record.create`, `search.lookupFields`, `query.runSuiteQL`, `https.get`, `file.load`, `config.load`, `currency.exchangeRate`). All seven were refused with the same error whichever the module, so every other governed call is reported too (ADR 0016, amendment 2026-12-20).

`cache.getCache()` was tested in new 2.1, 2.0 and 2.x Suitelets, and NetSuite refused all three. `getParameter()` was refused in a new 2.1 Suitelet and accepted in a 2.0 and a 2.x one, so it is not reported in a script with another version tag, or with none (not tested). That other script types and libraries are refused too is inferred from module-scope-parameter-and-cache and module-scope-parameter-and-cache-2-0 (ADR 0016, one mechanism). In the 2.1 Suitelets both calls worked when the file was uploaded over that of the existing script record. They are reported anyway, because the next deploy that creates the record, such as the first one to another account, fails.

A library loaded only lazily, with `require` inside an entry point, runs these calls fine (ADR 0016). Suppress the report with `// biome-ignore lint/plugin: loaded lazily`.

An ES module source with no `define` (TypeScript, or JavaScript with `import` and `export`) that is SuiteScript (it has an `@NApiVersion` or `@NScriptType` tag, or names an `N/` module) is read as the `define` its build makes. Its top-level statements are the callback, and calls through namespace and named imports count. Calls through a default import do not, because its value depends on the build's interop setting.

## Rule source

- Tier 0: [ADR 0004](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0004-assume-suitescript-2-1-only.md)
- Tier 0: [ADR 0016](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0016-minimal-reports-only-verified-unrunnable-files.md)
- Tier 1: [SAFE guide](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/SKILL.md)
- Tier 3: [Oracle help: SuiteScript 2.1 API Governance](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_157072844224.html)
- Verified: [unrunnable-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/unrunnable-entry-scripts.md)
- Verified: [module-scope-record-calls](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/module-scope-record-calls.md)
- Verified: [module-scope-search-call](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/module-scope-search-call.md)
- Verified: [module-scope-calls-lazy-library](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/module-scope-calls-lazy-library.md)
- Verified: [module-scope-parameter-and-cache](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/module-scope-parameter-and-cache.md)
- Verified: [module-scope-parameter-and-cache-2-0](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/module-scope-parameter-and-cache-2-0.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noRefusedModuleScopeCalls"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
