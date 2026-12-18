<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's entry in scripts/rule-sources.ts (description, sources,
  opt-in reason) or the fixture and cases in test/cases.ts, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noStackInResponse`

No `.stack`, or `JSON.stringify(e)` of a caught error (it carries the stack, verified), inside `response.write`/`writeLine` arguments or returned from a RESTlet entry point, and no caught error turned into a string (`String(e)`, a template or `+`: the same JSON, verified) inside `response.write`/`writeLine` arguments; only in files that declare `@NScriptType Suitelet` or `Restlet` (untagged files are not checked).

- **Severity:** warn
- **Presets:** recommended, all

## Example

Flagged when this rule alone is enabled:

```js
context.response.write({ output: e.stack });
```

Reported as warning: Do not send a stack trace to the client. (`noStackInResponse-suitelet.js`, line 11).

## Rule source

- Tier 0: [ADR 0005](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0005-guessing-rules-are-in-no-preset.md)
- Tier 1: [OWASP skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/SKILL.md)
- Verified: [error-serialisation](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/error-serialisation.md)
- Verified: [suitelet-write-error](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/suitelet-write-error.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noStackInResponse"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
