<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noUnsupportedServerPromise`

No `<module>.<function>.promise()` in a server script where the server has no such member (`file.load.promise`): it throws a TypeError.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
await file.load.promise({ id: 1 });
```

Reported as error: file.load.promise() throws a TypeError in server scripts: N/file has no module-level promise members there. Call file.load() instead. (`noUnsupportedServerPromise.js`, line 6).

## Details

Other examples are `render.xmlToPdf.promise` and `https.createSecretKey.promise`. `N/record`, `N/email`, `N/action`, `N/dataset` and others work; `N/dataStore`'s module-level functions have none.

Which functions have one is the server's own list, not Oracle's. It is verified for module-level functions in RESTlet, Suitelet, Scheduled and Map/Reduce scripts, and identical in all four. Other server script types are extrapolated (unverified, C-043) and still reported.

Methods of returned objects (a `dataStore` collection's, `Record.save`) are unverified and not reported, nor are modules the list does not cover.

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

Enable it with `"plugins": ["biome-plugin-suitescript/noUnsupportedServerPromise"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
