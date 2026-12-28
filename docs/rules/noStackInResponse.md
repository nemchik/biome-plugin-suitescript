<!--
  This page is generated. Do not edit it by hand: manual edits will be rejected.
  To change it, edit the rule's data (description, details, sources, preset, cases), which is at the
  end of src/rules/<name>.ts, or in scripts/rules/<name>.ts for a rule that still has that file, or
  its fixtures in test/fixtures/, then run `npm run build`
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

Only files that declare `@NScriptType Suitelet` or `Restlet` are checked, not untagged ones. One of the project's own modules or objects (`own.response`) is not taken for the response.

None of them is reported when it is only tested (`e.toString() === 'x'`, `String(e).includes('x')`, `/x/.test(String(e))`, `.length`, a condition), used as a key or passed to a `log` method. What any other method returns is, such as `String(e).trim()` or `String(e).split('\n')[0]`.

Text stored in a variable first (`const text = String(e); return { text };`) is not followed.

A RESTlet's function is checked when its own name is an entry point's (`get`, `post`, `put`, `delete`) or the module returns, exports or sets it under one, such as `doGet` in `return { get: doGet }`. One that reaches the module through a call (`get: wrap(doGet)`) or another object is not followed. That NetSuite reads `exports` is verified for a Suitelet and a scheduled script; for a RESTlet it is inferred from those.

## Rule source

- Tier 0: [ADR 0005](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/adr/0005-guessing-rules-are-in-no-preset.md)
- Tier 1: [OWASP skill](https://github.com/nemchik/biome-plugin-suitescript/blob/main/.agents/skills/netsuite-owasp-secure-coding/SKILL.md)
- Verified: [error-serialisation](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/error-serialisation.md)
- Verified: [suitelet-write-error](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/suitelet-write-error.md)
- Verified: [error-string-forms](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/error-string-forms.md)
- Verified: [unrunnable-entry-scripts](https://github.com/nemchik/biome-plugin-suitescript/blob/main/docs/verification/results/unrunnable-entry-scripts.md)

Enable it with `"plugins": ["biome-plugin-suitescript/noStackInResponse"]` or through a preset. See the [README](https://github.com/nemchik/biome-plugin-suitescript#readme).
