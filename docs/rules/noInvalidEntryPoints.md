<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noInvalidEntryPoints`

Returned entry points belong to the script type, include its required ones and use no 1.0 name (`recalc`, never called: verified).

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
define(['N/search'], (search) => ({ getInputData() { return 1; } }));
```

Reported as error: MapReduceScript requires entry point map or reduce. (`mr-missing.js`, line 1).

## Details

The script type is the declared `@NScriptType` or, without one, the single type the entry points imply.

A `define` script that returns none of its declared type's entry points is `requireEntryPoint`'s, for the types where NetSuite is verified to refuse it.

A module that may set its entry points on `exports` is not checked: a `define` that lists `exports` or `module`, or an ES module that uses `exports` and declares none of its own.

A factory given by name (`define([], factory)`) is followed to its function declaration, if nothing assigns it again, or its `const` function, unless the file declares the name anywhere else (a UMD wrapper's parameter). When it returns no entry point of the declared type, this rule reports it, not `requireEntryPoint`. NetSuite refuses that script record too, verified for a 2.1 Suitelet whose factory is a function declaration or a `const` arrow function ([named-factory-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/named-factory-entry-scripts.md)).

## Rule source

- Tier 1: [upgrade skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/references/script-type-changes.md)
- Tier 3: [Oracle help: entry point validation](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/chapter_4527904430.html)
- Tier 3: [Oracle help: validation errors](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4503568059.html)
- Tier 4: [acdvs `entry-points`](https://github.com/acdvs/eslint-plugin-suitescript/blob/master/lib/rules/entry-points.ts)
- Tier 4: [btonasse `entry-points`](https://github.com/btonasse/eslint-plugin-suitescript/blob/master/lib/rules/entry-points.js)
- Verified: [client-recalc-entry-point](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/client-recalc-entry-point.md)
- Verified: [client-recalc-not-called](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/client-recalc-not-called.md)
- Verified: [named-factory-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/named-factory-entry-scripts.md)
- Verified: [unrunnable-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/unrunnable-entry-scripts.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noInvalidEntryPoints"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
