# `N/crypto/certificate` refuses a call without any one of its required options, with `SSS_MISSING_REQD_ARGUMENT`

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-27
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/require-options-missing-certificates.js](../../../verification/probes/require-options-missing-certificates.js), run with `--param only=all`
- **Contradictions settled:** none
- **Issue:** [#347](https://github.com/nemchik/biome-plugin-suitescript/issues/347)

## Test

```js
/**
 * Does a module function called without one of its required options throw (#347)?
 * `requireOptions` reports such a call as an error, on the word of the type
 * definitions. require-options-missing tested `N/format`, `N/render`, `N/url` and a
 * few functions of `N/record` and `N/search`. This is `N/crypto/certificate`, on its
 * own because it needs a permission: without one, a call that names a certificate
 * ends in a permission error (crypto-hmac-algorithms), which could hide the answer.
 *
 * For each function: one call with all its required options (the control), then one
 * call per required option with only that one left out. A call that is accepted is as
 * much a result as an error: the rule would then report code that works. An error is
 * marked INCONCLUSIVE when the control fails with the same one, when it is a
 * permission error, or when a function is missing. A result is reported by its type
 * only, never its value.
 *
 * `--param only=all` runs every case. A module or a function, or how its name begins
 * (`N/record`, `N/workbook.createP`), runs only those, for a rerun when the time
 * budget skipped some.
 *
 * The certificate does not exist, so nothing is signed, and the controls of
 * `createSigner`, `createVerifier` and `signXml` should fail on it.
 *
 * `LIST_CERTIFICATES` VIEW is the set of certificate-signing, so no new execution
 * role.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @permission LIST_CERTIFICATES VIEW
 * @param only ^(all|N/[A-Za-z0-9/]+([.][A-Za-z0-9]+)?)$
 * @rule requireOptions
 */
define([], () => ({
    run({ only }) {
        const BUDGET_MS = 25000;
        const started = Date.now();
        const result = {};
        // Engine report: docs/verification/automation.md, "Engine report".
        result.engine = {
            graal: typeof Graal,
            guess:
                typeof Object.prototype.toSource === "function"
                    ? "2.0"
                    : typeof Promise === "function"
                      ? "2.1"
                      : "unknown",
            promise: typeof Promise,
            toSource: typeof Object.prototype.toSource,
        };
        const clean = (text) =>
            String(text)
                .replace(/https?:\/\/[^\s/]+/g, "<host>")
                .replace(/[\w.-]+\.netsuite\.com/gi, "<host>")
                .replace(/customrecord_\w+/gi, "<scratch type>")
                .replace(/\d{5,}/g, "<N>")
                .slice(0, 300);
        const failure = (e) => `THROWS: ${e?.name}: ${clean(e?.message)}`;

        // Each module is loaded when first used, so one that cannot load loses only its
        // cases, and a narrowed run loads only what it needs.
        const loaded = {};
        const notLoaded = {};
        result["modules not loaded"] = notLoaded;
        const load = (name, requireIt) => {
            notLoaded[name] = "neither callback ran before require returned";
            try {
                requireIt(
                    (module) => {
                        loaded[name] = module;
                        delete notLoaded[name];
                    },
                    (e) => {
                        notLoaded[name] = failure(e);
                    },
                );
            } catch (e) {
                notLoaded[name] = failure(e);
            }
        };
        const LOADERS = {
            "N/crypto/certificate": (ok, no) =>
                require(["N/crypto/certificate"], ok, no),
        };
        const use = (name) => {
            if (!(name in loaded) && !(name in notLoaded))
                load(name, LOADERS[name]);
            if (!loaded[name]) throw new Error(`${name} did not load`);
            return loaded[name];
        };

        const certId = "custcertificate_ssv_no_such";
        const xmlString = "<probe><body>probe</body></probe>";

        // The module, the function, all its required options, and what differs from the
        // usual: `extra` options every call gets, `only` these options left out, or no control.
        const CASES = [
            [
                "N/crypto/certificate",
                "createSigner",
                () => ({ algorithm: "SHA256", certId }),
            ],
            [
                "N/crypto/certificate",
                "createVerifier",
                () => ({ algorithm: "SHA256", certId }),
            ],
            [
                "N/crypto/certificate",
                "signXml",
                () => ({
                    algorithm: "SHA256",
                    certId,
                    rootTag: "probe",
                    xmlString,
                }),
            ],
            [
                "N/crypto/certificate",
                "verifyXmlSignature",
                () => ({ rootTag: "probe", signedXml: xmlString }),
            ],
        ];

        const describe = (value) =>
            value === null || value === undefined
                ? `accepted, returned ${value}`
                : `accepted, returned a value of type ${typeof value}`;
        const OUT_OF_TIME = "SKIPPED: out of time";
        const late = () => Date.now() - started > BUDGET_MS;
        // NetSuite can add keys to the object it is given (automation.md, lesson 40): pass a copy.
        const call = (module, fn, options) => {
            if (late()) return OUT_OF_TIME;
            try {
                return describe(use(module)[fn]({ ...options }));
            } catch (e) {
                return failure(e);
            }
        };
        /** Marks an error that does not show that the option left out is required. */
        const judge = (outcome, control) => {
            if (!outcome.startsWith("THROWS")) return outcome;
            let why;
            if (outcome === control)
                why = "the control fails with the same error";
            else if (/permission/i.test(outcome)) why = "a permission error";
            else if (/^THROWS: TypeError: .*is not a function/.test(outcome)) {
                why = "a function is missing";
            } else if (
                (control === undefined || control === OUT_OF_TIME) &&
                !outcome.includes("SSS_MISSING_REQD_ARGUMENT")
            ) {
                why = "no control to compare with";
            }
            return why ? `INCONCLUSIVE, ${why}: ${outcome}` : outcome;
        };
        let matched = 0;
        for (const [module, fn, build, how = {}] of CASES) {
            const name = `${module}.${fn}`;
            if (only !== "all" && !name.startsWith(only)) continue;
            matched += 1;
            if (late()) {
                result[name] = OUT_OF_TIME;
                continue;
            }
            const out = {};
            result[name] = out;
            let required;
            let extra;
            try {
                if (typeof use(module)[fn] !== "function") {
                    out.inconclusive = "the function does not exist here";
                    continue;
                }
                required = build();
                extra = how.extra?.() ?? {};
            } catch (e) {
                out.inconclusive = `options not built: ${failure(e)}`;
                continue;
            }
            let control;
            if (how.control !== false) {
                control = call(module, fn, { ...extra, ...required });
                out["all required options (control)"] = control;
            }
            for (const option of how.only ?? Object.keys(required)) {
                const { [option]: _left, ...rest } = required;
                const outcome = call(module, fn, { ...extra, ...rest });
                out[`without ${option}`] = judge(outcome, control);
            }
        }
        if (matched === 0) result.matched = "no function starts with that name";
        return result;
    },
}));
```

## Results

```json
{
    "N/crypto/certificate.createSigner": {
        "all required options (control)": "THROWS: CERTIFICATE_NOT_FOUND: Certificate 'custcertificate_ssv_no_such' not found",
        "without algorithm": "THROWS: SSS_MISSING_REQD_ARGUMENT: certificate.createSigner: Missing a required argument: options.algorithm",
        "without certId": "THROWS: SSS_MISSING_REQD_ARGUMENT: certificate.createSigner: Missing a required argument: options.certId"
    },
    "N/crypto/certificate.createVerifier": {
        "all required options (control)": "THROWS: CERTIFICATE_NOT_FOUND: Certificate 'custcertificate_ssv_no_such' not found",
        "without algorithm": "THROWS: SSS_MISSING_REQD_ARGUMENT: certificate.createVerifier: Missing a required argument: options.algorithm",
        "without certId": "THROWS: SSS_MISSING_REQD_ARGUMENT: certificate.createVerifier: Missing a required argument: options.certId"
    },
    "N/crypto/certificate.signXml": {
        "all required options (control)": "THROWS: CERTIFICATE_NOT_FOUND: Certificate 'custcertificate_ssv_no_such' not found",
        "without algorithm": "THROWS: SSS_MISSING_REQD_ARGUMENT: signXml: Missing a required argument: algorithm",
        "without certId": "THROWS: SSS_MISSING_REQD_ARGUMENT: signXml: Missing a required argument: certId",
        "without rootTag": "THROWS: SSS_MISSING_REQD_ARGUMENT: signXml: Missing a required argument: rootTag",
        "without xmlString": "THROWS: SSS_MISSING_REQD_ARGUMENT: signXml: Missing a required argument: xmlString"
    },
    "N/crypto/certificate.verifyXmlSignature": {
        "all required options (control)": "THROWS: SIGNATURE_TAG_INVALID_OR_MISSING: Signature tag invalid or missing.",
        "without rootTag": "THROWS: SSS_MISSING_REQD_ARGUMENT: certificate.verifyXmlSignature: Missing a required argument: rootTag",
        "without signedXml": "THROWS: SSS_MISSING_REQD_ARGUMENT: certificate.verifyXmlSignature: Missing a required argument: signedXml"
    },
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "modules not loaded": {}
}
```

Permissions (the level the probe's execution role held of each key it declared, read in the host):

```json
{
    "LIST_CERTIFICATES": "VIEW"
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4990,
        "before": 5000
    },
    "RESTlet host": {
        "after": 4960,
        "before": 5000
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

Each option the type definitions require was left out once, for the four functions of `N/crypto/certificate`. All 10 calls threw `SSS_MISSING_REQD_ARGUMENT`, and each message names the option left out:

| Function                                | Options, each left out alone                  |
| --------------------------------------- | --------------------------------------------- |
| `crypto/certificate.createSigner`       | `algorithm`, `certId`                         |
| `crypto/certificate.createVerifier`     | `algorithm`, `certId`                         |
| `crypto/certificate.signXml`            | `algorithm`, `certId`, `rootTag`, `xmlString` |
| `crypto/certificate.verifyXmlSignature` | `rootTag`, `signedXml`                        |

**No control succeeded.** The certificate does not exist, so `createSigner`, `createVerifier` and `signXml` with all their options threw `CERTIFICATE_NOT_FOUND`, and `verifyXmlSignature` threw `SIGNATURE_TAG_INVALID_OR_MISSING`. Those are other errors than the ones above, so the two are not the same failure.

It ran in a RESTlet. There is no `require-options-missing-certificates.expect.json`: this page settles no contradiction, which is when the [procedure](../automation.md) asks for one.

## Decision

[`requireOptions`](../../rules/requireOptions.md) did not change with this page. What it reports for these four functions is now verified. The rule's comment and its page still call these functions unverified; they are to be updated with a change to the rule.
