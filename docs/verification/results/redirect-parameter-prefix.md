# Suitelet redirect parameters without the `custparam` prefix

- **NetSuite version:** 2026.2
- **Account type:** sandbox (account preferences: "Execute SuiteScript 2.x Server Scripts as" 2.0, "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked)
- **Date:** 2026-12-16 (first run), 2026-12-17 (rerun that kept the raw output)
- **Method:** hand check by an agent with the maintainer's authorization, not a runner probe: two 2.1 Suitelets deployed with SuiteCloud `project:deploy` in a throwaway SDF project, Suitelet A opened in the logged-in browser session (once per redirect mode) and Suitelet B's page read; everything deleted afterwards
- **Script type:** Suitelet
- **Contradictions settled:** C-007
- **Issue:** [#71](https://github.com/nemchik/biome-plugin-suitescript/issues/71) (part 3), spec [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)

Oracle's `ServerResponse.sendRedirect` page (section_4315616450) says the parameters it passes must be prefixed `custparam`; its own sample passes unprefixed ones (C-007). `docs/rule-priority.md` names it among Oracle's documentation mistakes. The question: does NetSuite drop a redirect parameter without the prefix? The runner cannot answer it, because its host follows redirects and refuses them (#71).

## Test

The check ran twice, with the same design. The rerun's two Suitelets were deployed the same way (a throwaway SDF project, both 2.1, deployments in Testing) and keep the raw output below.

### Rerun (2026-12-17)

Suitelet A redirects to Suitelet B with one plain and one `custparam_`-prefixed parameter, plus a `via` parameter that names the branch that ran: `redirect.toSuitelet` by default, `ServerResponse.sendRedirect` when opened with `&mode=send`:

```js
/**
 * Hand check C-007, Suitelet A.
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/redirect", "N/http"], (redirect, http) => {
    const onRequest = (context) => {
        const mode =
            context.request.parameters.mode === "send"
                ? "sendRedirect"
                : "toSuitelet";
        const parameters = { plain: "1", custparam_prefixed: "2", via: mode };
        const scriptId = "customscript_bps7_redir_b";
        const deploymentId = "customdeploy_bps7_redir_b";
        try {
            if (mode === "sendRedirect") {
                context.response.sendRedirect({
                    type: http.RedirectType.SUITELET,
                    identifier: scriptId,
                    id: deploymentId,
                    parameters: parameters,
                });
            } else {
                redirect.toSuitelet({
                    scriptId: scriptId,
                    deploymentId: deploymentId,
                    parameters: parameters,
                });
            }
        } catch (e) {
            context.response.write(
                "A " + mode + " THROWS: " + e.name + ": " + e.message,
            );
        }
    };
    return { onRequest };
});
```

Suitelet B writes every parameter it received as plain text:

```js
/**
 * Hand check C-007, Suitelet B.
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
    const onRequest = (context) => {
        context.response.setHeader({
            name: "Content-Type",
            value: "text/plain",
        });
        context.response.write(JSON.stringify(context.request.parameters));
    };
    return { onRequest };
});
```

### First run (2026-12-16)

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

Raw output of the rerun: Suitelet B's page body, verbatim, and the parameter names of the URL it was opened at, in order. Three values are redacted: `compid` (the account id), and `script` and `deploy`, which after the redirect hold Suitelet B's internal script and deployment ids (numbers, not the script ids passed to the API). `whence` arrived empty.

`redirect.toSuitelet` (Suitelet A opened without `mode`):

```
{"compid":"<redacted>","whence":"","plain":"1","custparam_prefixed":"2","script":"<redacted>","deploy":"<redacted>","via":"toSuitelet"}
```

```
/app/site/hosting/scriptlet.nl: script, deploy, compid, plain, custparam_prefixed, via, whence
```

`ServerResponse.sendRedirect` (Suitelet A opened with `&mode=send`):

```
{"compid":"<redacted>","whence":"","plain":"1","custparam_prefixed":"2","script":"<redacted>","deploy":"<redacted>","via":"sendRedirect"}
```

```
/app/site/hosting/scriptlet.nl: script, deploy, compid, plain, custparam_prefixed, via, whence
```

Neither call threw (Suitelet A's `THROWS` text never appeared), and Suitelet A's own `mode` parameter was not carried over. The first run's raw page text was not kept: its notes recorded the same six names (compid, custparam_prefixed, deploy, plain, script, whence), `plain` 1 and `custparam_prefixed` 2 in both modes, and no error, which the rerun confirms.

## Explanation

A redirect parameter without the `custparam` prefix reaches the target Suitelet under its own name, with its value, through both (the rerun's `via` parameter shows each branch ran) `redirect.toSuitelet` and `ServerResponse.sendRedirect`. Nothing is dropped or renamed. So the `sendRedirect` page's "must be prefixed" sentence is wrong as a requirement, and its own unprefixed sample is right. The platform does not enforce the prefix.

Not tested: other redirect targets (`redirect.toRecord`, `toTaskLink`, `redirect.redirect` to a URL), a GET versus POST target, and a parameter whose name collides with one NetSuite adds (`script`, `deploy`, `compid`, `whence`).

## Decision

No rule relies on it, and none is added: an unprefixed redirect parameter works. C-007 is verified. With part 1 ([https-default-content-type](https-default-content-type.md), C-005) and part 2 ([crypto-api-secret](crypto-api-secret.md), C-006), this settles all three Oracle documentation mistakes that `docs/rule-priority.md` names (#71).
