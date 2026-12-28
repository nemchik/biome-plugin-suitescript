<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noUnknownModules`

No `N/` module that NetSuite doesn't have in an `import`, a `require` or a later `define`, `N/types` and `N/plugins/*` included.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```ts
import bogus from "N/bogus";
```

Reported as error: Invalid NetSuite module 'N/bogus'. (`es.ts`, line 4).

## Details

`N/types` and the `N/plugins/*` modules exist only in the type definitions, so loading one at run time with `import` or `require` throws MODULE_DOES_NOT_EXIST (verified, in a Custom GL Lines plug-in too; feature dependence was ruled out: Custom GL Lines and Server SuiteScript were enabled).

A dependency of a file's first `define` is `noUnknownModuleDependency`'s, and so is an import or re-export that the build of an ES module NetSuite reads keeps as a dependency. The `.js` name of a module NetSuite has, such as `N/file.js`, is `noModuleExtensions`'.

Re-exports (`export * from`, `export * as`, `export { X } from` without `type`) and a side-effect `import "N/types"` in TypeScript are read too. A plain TypeScript import of `N/types` is left to Biome's `useImportType`.

## Rule source

- Tier 2: [headintheclouddev `N/types`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/N/types.d.ts)
- Tier 4: [acdvs `no-invalid-modules`](https://github.com/acdvs/eslint-plugin-suitescript/blob/master/lib/rules/no-invalid-modules.ts)
- Tier 4: [btonasse `no-invalid-modules`](https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/no-invalid-modules.js)
- Verified: [n-types-load](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/n-types-load.md)
- Verified: [n-plugins-modules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/n-plugins-modules.md)
- Verified: [require-n-module-js-extension](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/require-n-module-js-extension.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noUnknownModules"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
