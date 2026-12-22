<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data file in scripts/rules/ (description, sources, preset,
  cases) or its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noUnknownModules`

Unknown `N/...` modules in an `import`, and a runtime load of `N/types` or an `N/plugins/*` module with `import` or `require`, which exist only in the type definitions (verified: they throw MODULE_DOES_NOT_EXIST, in a Custom GL Lines plug-in too; feature dependence was ruled out: Custom GL Lines and Server SuiteScript were enabled). A dependency of a file's first `define` is `noUnknownModuleDependency`'s (this rule keeps a later `define`'s), and so is an import or re-export that the build of an ES module NetSuite reads keeps as a dependency. Re-exports (`export * from`, `export * as`, `export { X } from` without `type`) and a side-effect `import "N/types"` in TypeScript are read too; a plain TypeScript import of `N/types` is left to Biome's `useImportType`.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```ts
import bogus from "N/bogus";
```

Reported as error: Invalid NetSuite module 'N/bogus'. (`es.ts`, line 4).

## Rule source

- Tier 2: [headintheclouddev `N/types`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/N/types.d.ts)
- Tier 4: [acdvs `no-invalid-modules`](https://github.com/acdvs/eslint-plugin-suitescript/blob/master/lib/rules/no-invalid-modules.ts)
- Tier 4: [btonasse `no-invalid-modules`](https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/no-invalid-modules.js)
- Verified: [n-types-load](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/n-types-load.md)
- Verified: [n-plugins-modules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/n-plugins-modules.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noUnknownModules"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
