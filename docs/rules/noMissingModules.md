<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noMissingModules`

Load `N/crypto`, `N/log` and `N/util` where they are used: `crypto` fails without its module (error), `log` and `util` are globals (warn).

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
const { createHash, HashAlg: algorithms } = crypto;
```

Reported as error: 'crypto' is used but N/crypto is not loaded. (`noMissingModules-library.js`, line 3).

## Details

Each module is reported once per file, at its first use. A missing `N/crypto` is an `error`, a missing `N/log` or `N/util` a `warn`.

`log` and `util` work without their modules (verified). [ADR 0019](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0019-preference-rules-say-why-they-exist.md) says why the rule asks for `N/log` and `N/util` anyway. Biome's `noUndeclaredVariables` reports every other module name that nothing declares.

That a server script has no `crypto` global is verified in a RESTlet and a Suitelet. That a client script cannot load `N/crypto` is Oracle's (its "Supported Script Types" table) and unverified.

## Rule source

- Tier 0: [ADR 0019](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0019-preference-rules-say-why-they-exist.md)
- Tier 1: [upgrade skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/SKILL.md)
- Tier 1: [SAFE guide](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/SKILL.md)
- Tier 1: [learning skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-learning/SKILL.md)
- Tier 2: [headintheclouddev `N/crypto`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/N/crypto.d.ts)
- Tier 3: [Oracle help: log object](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4387812838.html)
- Tier 3: [Oracle help: util Object](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4387813290.html)
- Verified: [globals-log-util](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/globals-log-util.md)
- Verified: [globals-log-util-suitelet](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/globals-log-util-suitelet.md)
- Verified: [globals-log-util-mapreduce](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/globals-log-util-mapreduce.md)
- Verified: [globals-log-util-scheduled](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/globals-log-util-scheduled.md)
- Verified: [globals-log-util-userevent](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/globals-log-util-userevent.md)
- Verified: [globals-log-util-entry-points](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/globals-log-util-entry-points.md)
- Verified: [client-globals-and-record-id](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/client-globals-and-record-id.md)
- Verified: [server-globals-browser-node](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-globals-browser-node.md)
- Verified: [server-globals-browser-node-suitelet](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-globals-browser-node-suitelet.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noMissingModules"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
