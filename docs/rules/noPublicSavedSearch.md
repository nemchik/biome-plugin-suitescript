<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noPublicSavedSearch`

No saved search made public from a script (`isPublic: true` in `search.create`, or `x.isPublic = true`).

- **Severity:** warn
- **Presets:** none (opt-in)
- **Opt-in:** the guide allows a public search once the business approves it, which the code cannot show

## Example

Flagged when this rule alone is enabled:

```js
isPublic: true,
```

Reported as warning: Do not make a saved search public from a script; set its audience through review once the business approves it. (`noPublicSavedSearch.js`, line 12).

## Rule source

- Tier 1: [SAFE guide](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-sdf-safe-guide/SKILL.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noPublicSavedSearch"]`. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
