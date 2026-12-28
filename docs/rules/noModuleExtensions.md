<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noModuleExtensions`

No `.js` in the module names of `define` and `require`, nor of a built-in module in an `import` (fixable).

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
define('named', ['N/log', 'N/bogus', './lib.js', 'N/record', 'N/search'], (log, bogus, lib, rec) => {
```

Reported as warning: Module name should not include file extension. (`bad.js`, line 1).

## Details

Change every name of a module together, in the whole project. `define` and `require([...])` load the same file of yours with or without `.js`, but `require("./helper.js")` with a single name loads nothing: it finds the module only if it was loaded as `./helper.js`, and throws "has not been loaded yet" if it was loaded as `./helper` (verified). So the fix is an unsafe one, which Biome applies only with `--write --unsafe`: run it on the whole project, not on one file.

Never name a built-in module with `.js`: that is an error, where a file of your own is a warning. In a RESTlet, for ten modules in the `require` or `define` list of a module, only one of `N/x` and `N/x.js` had loaded when `require` returned, sometimes the `.js` one, and the other had given no callback and no error by then (verified for `N/compress`, `N/crypto/random`, `N/currency`, `N/file`, `N/format`, `N/record`, `N/runtime`, `N/search`, `N/ui/serverWidget` and `N/xml`; for the other modules unverified, inferred from those). The one exception seen is `N/error` through the global `require`, which a module calls when it does not list `require`: it loaded by both names, as the same object (verified). An `import` or `export ... from` was not tested: it is reported because its build lists the name in a `define` (inferred).

A `require("./helper.js")` with a single name is checked only in a SuiteScript file or inside a `define`. Elsewhere it is Node's own `require`, which may need the extension.

## Rule source

- Tier 3: [Oracle help: Custom Module Dependency Paths](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4430268304.html)
- Tier 4: [btonasse `no-module-extensions`](https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/no-module-extensions.js)
- Tier 4: [amd `no-module-extensions`](https://github.com/acdvs/eslint-plugin-amd/blob/main/lib/rules/no-module-extensions.ts)
- Verified: [amd-module-loading](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/amd-module-loading.md)
- Verified: [require-single-name](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/require-single-name.md)
- Verified: [require-n-module-js-extension](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/require-n-module-js-extension.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noModuleExtensions"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
