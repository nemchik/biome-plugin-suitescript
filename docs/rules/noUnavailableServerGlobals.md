<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noUnavailableServerGlobals`

No browser or Node global that server scripts don't have (`console`, `window`, `fetch`, `Buffer`, `setTimeout`, ...).

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
document.title = 'x';
```

Reported as error: 'document' does not exist in server scripts. (`side-server.js`, line 4).

## Details

Every global it reports is verified as missing in a RESTlet and a Suitelet. That the other server script types lack the same ones is unverified, and so is the ReferenceError for any name but `console` and `fetch`. Code that a server never reaches is not reported: inside `if (typeof window !== "undefined")`, for example, no name is, because the server has no `window`. A check of a name the server has, such as `alert`, does not count. `if (window)` throws on a server, so `window` is reported there and the code behind it is not.

## Rule source

- Tier 1: [SAFE guide](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/SKILL.md)
- Tier 1: [SAFE guide quick reference](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/quick-reference.md)
- Tier 3: [Oracle help: FAQ](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/chapter_N3917921.html)
- Verified: [server-globals-browser-node](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-globals-browser-node.md)
- Verified: [server-globals-browser-node-suitelet](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-globals-browser-node-suitelet.md)
- Verified: [server-alert-call](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-alert-call.md)
- Verified: [server-console](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-console.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noUnavailableServerGlobals"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
