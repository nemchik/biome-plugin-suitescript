<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `requireArrayOption`

`email.send` `cc`/`bcc` and `recordView.viewItems` `fields` are arrays, not a single value (it throws).

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
email.send({ ...message, cc: 3 });
```

Reported as error: email.send() throws unless 'cc' is an array: wrap the value in [ ]. (`requireArrayOption.js`, line 9).

## Rule source

- Tier 2: [headintheclouddev `N/email`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/N/email.d.ts)
- Tier 2: [headintheclouddev `N/commerce/recordView`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/N/commerce/recordView.d.ts)
- Tier 2: [headintheclouddev verification `email-send-recipients`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/verification/results/email-send-recipients.md)
- Tier 2: [headintheclouddev verification `commerce-recordview`](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/verification/results/commerce-recordview.md)
- Verified: [email-send-scalar-cc](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/email-send-scalar-cc.md)
- Verified: [recordview-scalar-fields](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/recordview-scalar-fields.md)

Enable it with `"plugins": ["biome-plugin-suitescript/requireArrayOption"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
