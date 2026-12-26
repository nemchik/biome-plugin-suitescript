# NetSuite refuses a 2.1 Suitelet whose `define` callback is `async` or a generator

- **NetSuite version:** 2026.2
- **Account type:** sandbox ("Execute SuiteScript 2.x Server Scripts as" 2.0, "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked; read before and after, not changed)
- **Date:** 2026-12-26
- **Method:** hand check by an agent with the maintainer's authorization in that session ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)), not a runner probe: `project:deploy` of a disposable SDF project with SuiteCloud CLI 4.1.1, one new script record per deploy, status Testing; each Suitelet that was created was then opened with a same-origin request in the logged-in browser
- **Script type:** Suitelet
- **Contradictions settled:** none
- **Issue:** [#386](https://github.com/nemchik/biome-plugin-suitescript/issues/386)

## Test

Two 2.1 Suitelets that call no API in the `define` callback. The first has an `async` callback:

```js
/**
 * Hand check: define callback kind.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/search"], async (search) => {
    return {
        onRequest(context) {
            context.response.write("ran");
        },
    };
});
```

The second is the same with a generator, `define(["N/search"], function* (search) {`.

Controls, deployed first: a Suitelet with only `var early = typeof record.create;` at module scope was created and ran, and one with `var early = record.create({ type: "customer" });` there was refused, in 2.1, 2.0 and 2.x alike.

Three more cases were planned, with a `search.create()` before an `await`, after one, and in the generator. They were not deployed, because the plain cases were already refused.

## Results

Both were refused at `CUSTOM_OBJECT_CREATION`, with the same text:

```text
ERROR: An error occurred during custom object creation.
Details: SuiteScript 2.1 entry point scripts must implement one script type function.
```

## Explanation

The text is the one for a script that returns no entry point ([unrunnable-entry-scripts](unrunnable-entry-scripts.md)). An `async` function returns a Promise and a generator function an iterator, so the likely reason, inferred, is that NetSuite looks for the entry point on that object and does not wait for or run it. The callback's content then makes no difference to the outcome.

Not tested: an `async` callback that sets its entry points on `exports`, a library with an `async` callback, a compiled file with a top-level `await`, other script types, and 2.0 or 2.x.

## Decision

No rule was changed with this page. For [#386](https://github.com/nemchik/biome-plugin-suitescript/issues/386): a script whose own `define` callback is `async` or a generator and returns its entry points is unrunnable whatever it calls, so it meets the criterion for `minimal` ([ADR 0016](../../adr/0016-minimal-reports-only-verified-unrunnable-files.md)) as a finding of its own. Whether a call before or after the `await` is refused no longer matters for such a script. The report on a top-level `await` in an ES module stays unverified.

## Cleanup

Every script record with its deployment, every file and the folder were deleted the same day, by posting each object's own edit form after checking its id and name, and the folder with `N/record`. A SuiteQL query afterwards found no script, deployment, file or folder with the check's prefix. No setting was changed.
