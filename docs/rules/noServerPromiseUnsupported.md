<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noServerPromiseUnsupported`

No `<module>.<function>.promise()` in a server script where the server has no such member (`file.load.promise`, `render.xmlToPdf.promise`, `https.createSecretKey.promise`): it throws a TypeError. Which functions have one is the server's own list, not Oracle's, verified for module-level functions in RESTlet, Suitelet, Scheduled and Map/Reduce scripts, identical in all four (other server script types extrapolated (unverified), C-043, and still reported): `N/record`, `N/email`, `N/action`, `N/dataset` and others work, `N/dataStore`'s module-level functions have none; methods of returned objects (a `dataStore` collection's, `Record.save`) are unverified and not reported, nor are modules the list does not cover.

- **Severity:** error
- **Presets:** recommended, all

## Example

Flagged when this rule alone is enabled:

```js
await file.load.promise({ id: 1 });
```

Reported as error: file.load.promise() throws a TypeError in server scripts: N/file has no module-level promise members there. Call file.load() instead. (`noServerPromiseUnsupported.js`, line 6).

## Rule source

- Tier 3: [Oracle help: Promises in SuiteScript 2.1 Server Scripts](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_24165317531.html)
- Verified: [server-promise-members](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-promise-members.md)
- Verified: [server-promise-members-suitelet](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-promise-members-suitelet.md)
- Verified: [server-promise-members-scheduled](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-promise-members-scheduled.md)
- Verified: [server-promise-members-mapreduce](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-promise-members-mapreduce.md)
- Verified: [server-promises-other-modules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-promises-other-modules.md)
- Verified: [server-promises](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-promises.md)
- Verified: [server-promises-record](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-promises-record.md)
- Verified: [server-promises-modules](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-promises-modules.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noServerPromiseUnsupported"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
