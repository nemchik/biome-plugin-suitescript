<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data file in scripts/rules/ (description, sources, preset,
  cases) or its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noUnavailableServerGlobals`

No browser or Node global that does not exist in server scripts (`document`, `window`, `fetch`, `btoa`, `Buffer`, `TextEncoder`, `DOMParser`, `setTimeout` and others, verified), pointing to the `N/` replacement (`N/https`, `N/encode`, `N/xml`, `N/task`) where there is one.

- **Severity:** error
- **Presets:** recommended, all

## Example

Flagged when this rule alone is enabled:

```js
document.title = 'x';
```

Reported as error: 'document' does not exist in server scripts. (`side-server.js`, line 4).

## Rule source

- Tier 1: [SAFE guide](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/SKILL.md)
- Tier 3: [Oracle help: FAQ](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/chapter_N3917921.html)

Enable it with `"plugins": ["biome-plugin-suitescript/noUnavailableServerGlobals"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
