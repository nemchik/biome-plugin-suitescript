<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noUnsanitizedHtml`

No non-static value assigned to `innerHTML`/`outerHTML` or passed to `insertAdjacentHTML`/`document.write` (client scripts).

- **Severity:** error
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
el.innerHTML = userInput;
```

Reported as error: Do not write unsanitized HTML; use textContent for untrusted data. (`r-client.js`, line 5).

## Details

Static HTML is a string literal, a template or a concatenation, and may read variables declared in the same file whose only value is static HTML. A variable that anything else writes (an assignment, a loop, a second declaration) is reported.

## Rule source

- Tier 1: [OWASP skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/SKILL.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noUnsanitizedHtml"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
