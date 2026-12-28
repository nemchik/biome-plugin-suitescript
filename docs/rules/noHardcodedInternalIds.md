<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noHardcodedInternalIds`

No numeric internal id passed to `search.load`, `record.load`, `file.load` and others; use a script parameter or a script id.

- **Severity:** warn
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
search.load({ id: 1001 });
```

Reported as warning: Hard-coded internal id passed to search.load(); the record may have another id in another account or sandbox, so use the saved search's script id (customsearch_...) or a script parameter. (`noHardcodedInternalIds.js`, line 14).

## Details

The other calls are `render.mergeEmail` and the `setTemplateById` of a renderer that `render.create()` gives in the same file.

## Rule source

- Tier 1: [OWASP skill, environment-specific values](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/references/05-security-misconfiguration.md)
- Tier 2: [headintheclouddev `N/render`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/N/render.d.ts)

Enable it with `"plugins": ["biome-plugin-suitescript/noHardcodedInternalIds"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
