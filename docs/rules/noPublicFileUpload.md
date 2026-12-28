<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noPublicFileUpload`

No `isOnline: true` (public file).

- **Severity:** warn
- **Presets:** none (opt-in)
- **Opt-in:** public assets legitimately set `isOnline`

## Example

Flagged when this rule alone is enabled:

```js
file.isOnline = true;
```

Reported as warning: isOnline: true makes the file publicly accessible. (`r-server.js`, line 64).

## Rule source

- Tier 0: [ADR 0005](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0005-guessing-rules-are-in-no-preset.md)
- Tier 1: [OWASP skill: file upload](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/references/07-file-upload-download.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noPublicFileUpload"]`. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
