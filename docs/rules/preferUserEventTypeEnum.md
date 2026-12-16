<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `preferUserEventTypeEnum`

Compare a user event's `context.type` with `context.UserEventType` members, not string literals.

- **Severity:** warn
- **Presets:** all

## Example

Flagged when this rule alone is enabled:

```js
if (context.type === 'view') return;
```

Reported as warning: Compare the user event type with context.UserEventType.VIEW instead of the string 'view'. (`preferUserEventTypeEnum.js`, line 8).

## Rule source

- Tier 1: [upgrade skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-suitescript-upgrade/SKILL.md)
- Tier 3: [Oracle help: context.UserEventType](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4407992596.html)

Enable it with `"plugins": ["biome-plugin-suitescript/preferUserEventTypeEnum"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
