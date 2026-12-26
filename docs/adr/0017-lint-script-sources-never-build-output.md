# Lint script sources, never build output

The plugin lints **script sources**, the files developers write: JavaScript deployed as it is, and the TypeScript or ES-module files a build compiles for the File Cabinet. It never lints build output, and no doc, rule or test recommends it, not even as a stopgap for a rule that cannot read a source yet (maintainer decision, 2026-12-21). A problem is caught where developers edit, before the build, with line numbers that point at the code they wrote. Compiled output also hides what the rules look for and misleads Biome's own rules. Measured with swc's AMD output in [#271](https://github.com/nemchik/biome-plugin-suitescript/issues/271):

- swc names the `N/log` parameter `_log`, so `log.*` calls are not recognised.
- A call through a named import compiles to `(0, _record.create)(...)`, which the rules do not read as a module call.
- Biome's `noRedundantUseStrict` reports the compiler's `"use strict"`, but NetSuite runs each file as a script, so a 2.1 file is strict only with the directive ([strict-mode](../verification/results/strict-mode.md)).

## Considered Options

- **Run `configs/minimal` on the compiled output after the build** (#271, option 1). It gave no false positives on 287 compiled files of a working SDF project, but missed the `_log` and `(0, f)()` calls above, and it reports after the build, on code nobody edits. Rejected.
- **Make the rules read ES-module sources** (#271, option 2): top-level statements are the `define` factory, value imports are its dependencies, and runtime exports are the entry points. Chosen.

## Consequences

- TypeScript and ES-module support comes from the rules reading sources ([#271](https://github.com/nemchik/biome-plugin-suitescript/issues/271)). Before it landed, `minimal` checked only the tags on a TypeScript source; that gap was accepted, not filled by linting the output. Since #271, `noApiCallInDefine` (now `noRefusedModuleScopeCalls`), `requireEntryPoint`, `noUnknownModuleDependency` and `noSuiteScript21OnlyDependency` read an ES module with no `define` that declares `@NScriptType` or imports or re-exports an `N/` module as the `define` its build makes. In TypeScript only what every compiler keeps counts as a dependency (a side-effect import or an `export *`, which `noSuiteScript21OnlyDependency` reads since [#290](https://github.com/nemchik/biome-plugin-suitescript/issues/290)), since a compiler drops an import used only as a type. Since [#371](https://github.com/nemchik/biome-plugin-suitescript/issues/371) `noUnsupportedModuleInCustomTool` reads such imports too, but not re-exports. `noAmdNameInScript` and `requireDefineInScript` have nothing to read in an ES module, and `noSuiteScript20SyntaxError` and `noModernSyntaxInSuiteScript20` skip `.ts` files and, since [#289](https://github.com/nemchik/biome-plugin-suitescript/issues/289), `.js` files with a top-level `import` or `export`: the build target decides their syntax.
- A rule may still read a shape a compiler happens to emit when NetSuite runs it and a source can be written that way, such as entry points set on `exports` ([unrunnable-entry-scripts](../verification/results/unrunnable-entry-scripts.md), fourth round). No rule is changed only so that it works on build output.
- The README and the adoption guide scope Biome to script sources with `includes` and leave build output out.
