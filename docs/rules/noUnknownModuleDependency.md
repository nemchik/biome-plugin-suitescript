<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noUnknownModuleDependency`

No `N/` module that NetSuite doesn't have as a dependency of a file's first `define`, `N/types` and `N/plugins/*` included.

- **Severity:** error
- **Presets:** minimal, recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
import 'N/types';
```

Reported as error: N/types exists only in the type definitions, so NetSuite cannot load this file. Use import type or export type for its types instead. (`esm-types-loads.js`, line 7).

## Details

NetSuite refuses the script record, for client scripts too, and a library throws MODULE_DOES_NOT_EXIST as it loads (verified).

A list written in the `define()` call counts whatever the factory is: NetSuite refused a 2.1 Suitelet with the factory inline, given by name, built by a call, in parentheses or an object ([define-list-any-factory](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/define-list-any-factory.md)). Another `@NApiVersion` or script type, a library, and a UMD wrapper's `define([...], factory)`, are inferred from it (ADR 0016's one-mechanism amendment). A list held in a variable counts only beside an inline factory.

The `N/plugins/*` modules the type definitions declare are reported in plug-ins too: a running Custom GL Lines plug-in that lists `N/plugins/glPlugin` fails to load (verified; feature dependence was ruled out: Custom GL Lines and Server SuiteScript were enabled).

A module counts as existing when the type definitions declare it or Oracle's "SuiteScript 2.1 Modules" list documents it. That the list is complete is an assumption (ADR 0016), so if the rule reports a real module that NetSuite loads, open an issue so it can be added. The `.js` name of a module that exists, such as `N/compress.js`, is not reported here: `noModuleExtensions` reports it. A library that lists `N/compress.js` loaded, and none of the eleven modules tried threw MODULE_DOES_NOT_EXIST under its `.js` name (verified; for the others inferred).

In an ES module source with no `define` that is SuiteScript (it has an `@NApiVersion` or `@NScriptType` tag, or names an `N/` module), the imports and re-exports its build keeps as dependencies count: every one in JavaScript except with empty braces (`export {} from`), and in TypeScript a side-effect import or an `export *` (a compiler drops an import used only as a type). One in a `declare module` block does not count.

## Rule source

- Tier 0: [ADR 0016](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0016-minimal-reports-only-verified-unrunnable-files.md)
- Tier 2: [headintheclouddev `N/types`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/N/types.d.ts)
- Tier 3: [Oracle help: SuiteScript 2.1 Modules](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/chapter_4220488571.html)
- Tier 4: [acdvs `no-invalid-modules`](https://github.com/acdvs/eslint-plugin-suitescript/blob/master/lib/rules/no-invalid-modules.ts)
- Tier 4: [btonasse `no-invalid-modules`](https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/no-invalid-modules.js)
- Verified: [library-load-tags-and-modules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/library-load-tags-and-modules.md)
- Verified: [unrunnable-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/unrunnable-entry-scripts.md)
- Verified: [n-types-load](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/n-types-load.md)
- Verified: [n-plugins-modules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/n-plugins-modules.md)
- Verified: [require-n-module-js-extension](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/require-n-module-js-extension.md)
- Verified: [define-list-any-factory](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/define-list-any-factory.md)
- Verified: [umd-define-amd](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/umd-define-amd.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noUnknownModuleDependency"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
