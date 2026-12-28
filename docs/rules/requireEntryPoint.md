<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `requireEntryPoint`

A client or server script with `@NScriptType` returns at least one entry point of that type from its first `define`.

- **Severity:** error
- **Presets:** minimal, recommended, strict

## Example

Flagged when this rule alone is enabled:

```ts
import * as runtime from 'N/runtime';
```

Reported as error: @NScriptType Suitelet exports no Suitelet entry point by name (NetSuite does not read a default export), so NetSuite refuses the script record; export one of onRequest. (`esm-export-default-function.ts`, line 7).

## Details

NetSuite refuses the script record otherwise: verified for a client script and a Suitelet, and by ADR 0016 for every server script type.

Every `return` the factory can reach counts, also one inside an `if` or another statement. When one of them cannot be read (a call, a spread), the script is not reported.

EventSubscriber, custom record action, SPA server and plug-in scripts are not checked: their entry point names, or NetSuite's check of them, are unverified. Oracle documents `handle` as the EventSubscriber entry point, and SDF deploys a script that returns `handler` instead, which then fails when its event comes ([event-subscriber-entry-point](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/event-subscriber-entry-point.md)).

A `define` given its factory by name (`define([], factory)`) is `noInvalidEntryPoints`' when it returns no entry point. NetSuite refuses that script record too, verified for a 2.1 Suitelet whose factory is a function declaration or a `const` arrow function ([named-factory-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/named-factory-entry-scripts.md)).

An ES module source with no `define` is read by its runtime exports, which its build sets on `exports`. One that exports none of its type's entry points by name is reported, including a misnamed export and `export default { onRequest }`, which NetSuite does not unwrap (verified with swc and tsc output). TypeScript's `import x = require(...)` makes a file an ES module too: that NetSuite refuses such a file is inferred from [compiled-entry-point-shapes](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/compiled-entry-point-shapes.md) (ADR 0016's one-mechanism amendment), since tsc emits the same `define` call, dependencies and exports for it as for `import * as x`. A file that names `exports` itself is not reported: it may set an entry point there. One that sets `module.exports` is: the compiled `define` does not list `module`.

A file that declares or imports a `define` of its own (`import define from ...`, a parameter named `define`) is not reported: nothing says whose `define` it calls.

## Rule source

- Tier 0: [ADR 0016](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0016-minimal-reports-only-verified-unrunnable-files.md)
- Tier 1: [upgrade skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/references/script-type-changes.md)
- Tier 3: [Oracle help: entry point validation](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/chapter_4527904430.html)
- Tier 3: [Oracle help: validation errors](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4503568059.html)
- Tier 4: [acdvs `entry-points`](https://github.com/acdvs/eslint-plugin-suitescript/blob/master/lib/rules/entry-points.ts)
- Tier 4: [btonasse `entry-points`](https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/entry-points.js)
- Verified: [client-recalc-entry-point](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/client-recalc-entry-point.md)
- Verified: [compiled-entry-point-shapes](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/compiled-entry-point-shapes.md)
- Verified: [named-factory-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/named-factory-entry-scripts.md)
- Verified: [nscripttype-value-case](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/nscripttype-value-case.md)
- Verified: [unrunnable-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/unrunnable-entry-scripts.md)

Enable it with `"plugins": ["biome-plugin-suitescript/requireEntryPoint"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
