# On a form with no client script, a button's `functionName` does nothing visible, and throws a ReferenceError in the console

- **NetSuite version:** 2026.2
- **Account type:** sandbox ("Execute SuiteScript 2.x Server Scripts as" 2.0, "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked; read before and after, not changed)
- **Date:** 2026-12-26
- **Method:** hand check by an agent with the maintainer's authorization in that session ([ADR 0015](../../adr/0015-agents-run-hand-checks-only-when-the-maintainer-authorizes-them.md)), not a runner probe: one `project:deploy` of a disposable SDF project with SuiteCloud CLI 4.1.1, the Suitelet opened in Chrome and its button clicked
- **Script type:** Suitelet (2.1)
- **Contradictions settled:** none
- **Issue:** [#205](https://github.com/nemchik/biome-plugin-suitescript/issues/205)

## Test

```js
/**
 * Hand check: a button whose function no client script defines.
 *
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/ui/serverWidget"], (serverWidget) => ({
    onRequest: ({ response }) => {
        const form = serverWidget.createForm({ title: "bpsev3 button" });
        form.addButton({
            id: "custpage_bpsev3_button",
            label: "bpsev3 press",
            functionName: "bpsev3Missing",
        });
        response.writePage({ pageObject: form });
    },
}));
```

Opened in Chrome. The button was clicked once as it is. Then the function was defined in the page (`window.bpsev3Missing = ...`) and the button was clicked again, as a control.

## Results

The page was created with this handler on the button:

```js
require([], function(){ bpsev3Missing(); }); return false;
```

First click: nothing changed on the page, and no message appeared. The console showed one uncaught error (stack left out):

```text
ReferenceError: bpsev3Missing is not defined
```

Second click, with the function defined: it ran once, with no error.

## Explanation

The learning skill says that such a button "will fail silently". That is right for the user, who sees nothing. A developer sees the ReferenceError in the console. The control shows that the button works once a global function with that name exists; here it was set on `window`.

Not tested: a form with a client script that does not export the function, a button added in a user event's `beforeLoad`, and `addButton` on other objects.

## Decision

No rule was changed with this page. For [#205](https://github.com/nemchik/biome-plugin-suitescript/issues/205): the failure is verified, for a form with no client script. The code does nothing, which [ADR 0013](../../adr/0013-rule-severity-means-it-breaks-or-it-should-not-be-done.md) counts as an `error`, but one file cannot show whether the function comes from elsewhere, so a rule that guesses stays out of the presets ([ADR 0005](../../adr/0005-guessing-rules-are-in-no-preset.md)).

## Cleanup

The Suitelet with its deployment, its file and the folder were deleted the same day. A SuiteQL query afterwards found no script, deployment, file or folder with the check's prefix. No setting was changed.
