<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noUnsupportedModuleInCustomTool`

No `N/llm` or `N/sftp` in the `define()` of a script with `@NScriptType CustomTool` (it deploys, but calling the tool fails, verified).

- **Severity:** error
- **Presets:** minimal, recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
define(["N/llm", "N/record", "N/sftp"], (llm, record, sftp) => ({
```

Reported as error: N/llm is not supported in custom tool scripts. The tool deploys, but calling it fails. Remove the module. (`noUnsupportedModuleInCustomTool.js`, line 5).

## Details

The call fails with "Couldn't load modules in the custom tool script because it uses unsupported modules." ([custom-tool-modules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/custom-tool-modules.md)). `N/http` and `N/https` load in a tool and are not reported, although the SAFE guide says they are not supported ([C-053](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/contradictions.md#c-053)).

The tools tested had an inline factory. One given by name, built by a call, in parentheses or an object counts too. That such a tool fails is inferred (ADR 0016's one-mechanism amendment): NetSuite refused a Suitelet that listed a missing module in each of those forms, so it loads the list whatever the factory is ([define-list-any-factory](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/define-list-any-factory.md)).

In an ES module source with no `define`, an import its build keeps as a dependency counts: in JavaScript, every import except one with empty braces (`import {} from`); in TypeScript, only a side-effect import (`import "N/sftp"`) outside a `declare module` block. That NetSuite refuses a compiled tool is inferred from the same page (ADR 0016's one-mechanism amendment): none was deployed.

`noWrongScriptTypeModules` reports the two modules in shapes that were not tested: a file tagged other than `@NApiVersion 2.1`, a list held in a variable, a `define()` that has a module id, is not the first or is not a top-level statement, a file with both a `define()` and an `import` or `export` (its build nests that `define()` in its own), and any other import but an `import type`. Neither rule reports a module that a tool loads with `require()` or re-exports (`export * from`), one in a list held in a variable beside a factory that is not inline, nor a library that a tool loads; what those do is unverified.

## Rule source

- Tier 0: [ADR 0016](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0016-minimal-reports-only-verified-unrunnable-files.md)
- Tier 3: [Oracle help: SuiteScript 2.1 custom tool script type](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/article_1185045525.html)
- Tier 3: [Oracle help: Custom tool script error messages](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_0804032431.html)
- Tier 1: [SAFE guide, pitfall 83](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/SKILL.md) (it also lists `N/http` and `N/https`, which load in a custom tool, and does not name `N/llm`)
- Verified: [custom-tool-modules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/custom-tool-modules.md)
- Verified: [compiled-entry-point-shapes](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/compiled-entry-point-shapes.md)
- Verified: [define-list-any-factory](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/define-list-any-factory.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noUnsupportedModuleInCustomTool"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
