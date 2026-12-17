# Suitelet redirect parameters without the `custparam` prefix

- **NetSuite version:** 2026.2
- **Account type:** sandbox (account preferences: "Execute SuiteScript 2.x Server Scripts as" 2.0, "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked)
- **Date:** 2026-12-16
- **Method:** hand check by an agent with the maintainer's authorization, not a runner probe: two 2.1 Suitelets deployed with SuiteCloud `project:deploy` in a throwaway SDF project, Suitelet A opened in the logged-in browser session (once per redirect mode) and Suitelet B's page read; everything deleted afterwards
- **Script type:** Suitelet
- **Contradictions settled:** C-007
- **Issue:** [#71](https://github.com/nemchik/biome-plugin-suitescript/issues/71) (part 3), spec [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)

Oracle's `ServerResponse.sendRedirect` page (section_4315616450) says the parameters it passes must be prefixed `custparam`; its own sample passes unprefixed ones (C-007). `docs/rule-priority.md` names it among Oracle's documentation mistakes. The question: does NetSuite drop a redirect parameter without the prefix? The runner cannot answer it, because its host follows redirects and refuses them (#71).

## Test

Suitelet A redirects to Suitelet B with one plain and one `custparam_`-prefixed parameter, by `redirect.toSuitelet` by default and by `ServerResponse.sendRedirect` when opened with `&mode=send`:

```js
/**
 * #71 part 3, Suitelet A.
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/redirect", "N/http"], (redirect, http) => ({
    onRequest({ request, response }) {
        const parameters = { plain: "1", custparam_prefixed: "2" };
        const scriptId = "customscript_bps_probe_redir_b";
        const deploymentId = "customdeploy_bps_probe_redir_b";
        const mode =
            request.parameters.mode === "send"
                ? "sendRedirect"
                : "redirect.toSuitelet";
        try {
            if (mode === "sendRedirect") {
                response.sendRedirect({
                    type: http.RedirectType.SUITELET,
                    identifier: scriptId,
                    id: deploymentId,
                    parameters,
                });
            } else {
                redirect.toSuitelet({ scriptId, deploymentId, parameters });
            }
        } catch (e) {
            response.write(
                JSON.stringify({
                    suiteletA: mode,
                    error: "THROWS: " + e.name + ": " + e.message,
                }),
            );
        }
    },
}));
```

Suitelet B prints the name of every parameter it received, and the values of the test's own two only (NetSuite adds parameters, such as `compid`, whose values identify the account):

```js
/**
 * #71 part 3, Suitelet B.
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => ({
    onRequest({ request, response }) {
        const out = { suiteletB: "reached" };
        try {
            const p = request.parameters || {};
            out.parameterNames = Object.keys(p).sort();
            out.testValues = {};
            for (const k of out.parameterNames) {
                if (/plain|prefixed/i.test(k)) out.testValues[k] = p[k];
            }
        } catch (e) {
            out.error = "THROWS: " + e.name + ": " + e.message;
        }
        response.write(JSON.stringify(out));
    },
}));
```

## Results

As recorded during the check (the raw page text was not kept; the names are listed in sorted order, as Suitelet B prints them):

```
redirect.toSuitelet (Suitelet A, default):
  landed on Suitelet B; parameters: compid, custparam_prefixed, deploy, plain, script, whence
  plain = 1, custparam_prefixed = 2
response.sendRedirect (Suitelet A, &mode=send):
  the same: compid, custparam_prefixed, deploy, plain, script, whence
  plain = 1, custparam_prefixed = 2
```

Neither call threw.

## Explanation

A redirect parameter without the `custparam` prefix reaches the target Suitelet under its own name, with its value, through both `redirect.toSuitelet` and `ServerResponse.sendRedirect`. Nothing is dropped or renamed. So the `sendRedirect` page's "must be prefixed" sentence is wrong as a requirement, and its own unprefixed sample is right. The platform does not enforce the prefix.

Not tested: other redirect targets (`redirect.toRecord`, `toTaskLink`, `redirect.redirect` to a URL), a GET versus POST target, and a parameter whose name collides with one NetSuite adds (`script`, `deploy`, `compid`, `whence`).

## Decision

No rule relies on it, and none is added: an unprefixed redirect parameter works. C-007 is verified. With part 1 ([https-default-content-type](https-default-content-type.md), C-005) and part 2 ([crypto-api-secret](crypto-api-secret.md), C-006), this settles all three Oracle documentation mistakes that `docs/rule-priority.md` names (#71).
