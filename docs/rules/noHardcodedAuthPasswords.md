<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noHardcodedAuthPasswords`

No string literal passed as a password to `auth.changePassword`/`changeEmail`.

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
auth.changePassword({ currentPassword: 'a', newPassword: 'b' });
```

Reported as error: Do not hard-code the currentPassword in a script. (`r-server.js`, line 47).

## Rule source

- Tier 3: [Oracle help: security considerations](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/chapter_159804448843.html)
- Tier 3: [Oracle help: auth.changePassword](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4298157647.html)

Enable it with `"plugins": ["biome-plugin-suitescript/noHardcodedAuthPasswords"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
