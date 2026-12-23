<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data file in scripts/rules/ (description, details, sources,
  preset, cases) or its fixtures in test/fixtures/, then run `npm run build`
  and `npm run docs` and commit the result. See docs/rule-priority.md.
-->

# `noStackInResponse`

No stack trace sent to the client: a caught error's `.stack`, or the error as JSON or a string, in a Suitelet or RESTlet response.

- **Severity:** warn
- **Presets:** recommended, strict

## Example

Flagged when this rule alone is enabled:

```js
context.response.write({ output: e.stack });
```

Reported as warning: Do not send a stack trace to the client. (`noStackInResponse-suitelet.js`, line 11).

## Details

Reported inside `response.write`/`writeLine` arguments or returned from a RESTlet entry point: `.stack`, and `JSON.stringify(e)` of a caught error, which carries the stack (verified).

Reported in the same places: a caught error turned into a string (`String(e)`, `e.toString()`, a template or `+`). For a NetSuite error that gives the same JSON, stack included; for a plain JavaScript error it gives only the name and message (verified). The rule can't tell which one was caught, so send `e.message`.

Only files that declare `@NScriptType Suitelet` or `Restlet` are checked, not untagged ones.

Text that is only compared (`e.toString() === 'x'`), read (`String(e).includes('x')`), used as a key or passed to a `log` method is not reported. Text a string method returns, such as `String(e).trim()`, is.

A RESTlet's function is checked when its own name is an entry point's (`get`, `post`, `put`, `delete`). One returned under another name, such as `doGet` in `return { get: doGet }`, is not followed.

## Rule source

- Tier 0: [ADR 0005](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0005-guessing-rules-are-in-no-preset.md)
- Tier 1: [OWASP skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/SKILL.md)
- Verified: [error-serialisation](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/error-serialisation.md)
- Verified: [suitelet-write-error](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/suitelet-write-error.md)
- Verified: [error-string-forms](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/error-string-forms.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noStackInResponse"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
