<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noServerLocaleDateString`

No `toLocaleDateString`, `toLocaleTimeString` or `toLocaleString` on a `Date` in a server script without a `timeZone` option.

- **Severity:** warn
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
date: when.toLocaleDateString(),
```

Reported as warning: toLocaleDateString() in a server script uses the server's time zone, not the user's time zone preference; use N/format's format.format() or pass an explicit timeZone option. (`noServerLocaleDateString.js`, line 11).

## Details

It renders in the server's time zone, not the user's preference, also for a `Date` from `format.parse` with a `timezone` (verified). Use `N/format`.

## Rule source

- Tier 3: [Oracle help: Formats for Converting Dates to Local Date Strings](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/subsect_159526522746.html)
- Tier 2: [headintheclouddev `N/format`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/N/format.d.ts)
- Verified: [date-locale-string](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/date-locale-string.md)
- Verified: [server-locale-date](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-locale-date.md)
- Verified: [server-locale-timezone](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/server-locale-timezone.md)
- Verified: [format-parse-timezone](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/format-parse-timezone.md)
- Verified: [format-parse-locale-methods](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/format-parse-locale-methods.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noServerLocaleDateString"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
