# Signing and verifying with a real certificate: SHA-1 against SHA-256

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-17
- **Method:** deployed RESTlet (the suitescript-verify runner; it declares a permission, so it runs in the runner's RESTlet host)
- **Script type:** RESTlet
- **Probe:** [verification/probes/certificate-signing.js](../../../verification/probes/certificate-signing.js)
- **Contradictions settled:** none
- **Issue:** [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)

**Setup.** The maintainer uploaded a throwaway certificate with the script id `custcertificate_bps_probe` by hand for the run, and deleted it afterwards (the deletion was clicked but not confirmed at the time, as the session expired; on 2026-12-17 the Certificate Settings list no longer had it, so the deletion is confirmed). `LIST_CERTIFICATES` at `VIEW` was enough for every call. The account preference "Execute SuiteScript 2.x Server Scripts as" was 2.0, with "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked; the probe is tagged 2.1 and reported the 2.1 engine.

## Test

```js
/**
 * Does `N/crypto/certificate` sign and verify with SHA-1 (#230)? The type
 * definitions comment out `HashAlg.SHA1` and Oracle lists SHA256, SHA384 and
 * SHA512, yet crypto-hmac-algorithms found `certificate.HashAlg.SHA1` at
 * runtime and `createSigner` reaching the certificate lookup with 'SHA1'
 * (refused there for a missing permission). This signs and verifies with a
 * real certificate, with the algorithm as a string and as a `HashAlg` member,
 * SHA-1 against SHA-256 as the control, and reports each step's success or
 * error. A missing certificate is the control for the lookup.
 *
 * Needs a throwaway certificate with the script id
 * `custcertificate_bps_probe`, which the maintainer uploads by hand (Setup >
 * Company > Certificates; an agent never does). Without it every real-
 * certificate case reports the missing-certificate error. Nothing derived from
 * the key is returned: only the signature's type and length, and whether
 * verify accepted it.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @permission LIST_CERTIFICATES VIEW
 * @rule noWeakHash
 */
define(["N/crypto/certificate"], (certificate) => ({
    run() {
        const result = {};
        const certId = "custcertificate_bps_probe";
        // Error messages may echo key material; never let it into the output.
        const redact = (text) =>
            String(text).replace(/[0-9a-f]{16,}/gi, "<HEX>");
        const fail = (at, e) =>
            `THROWS at ${at}: ${e?.name}: ${redact(e?.message)}`;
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

        const signAndVerify = (label, algorithm, cert = certId) => {
            const signKey = `sign with ${label}`;
            const verifyKey = `verify with ${label}`;
            let at = "createSigner";
            let signature;
            try {
                const signer = certificate.createSigner({
                    algorithm,
                    certId: cert,
                });
                at = "update";
                signer.update({ input: "x" });
                at = "sign";
                signature = signer.sign();
                result[signKey] =
                    `signature ${typeof signature}, length ${String(signature).length}`;
            } catch (e) {
                result[signKey] = fail(at, e);
                return;
            }
            at = "createVerifier";
            try {
                const verifier = certificate.createVerifier({
                    algorithm,
                    certId: cert,
                });
                at = "update";
                verifier.update({ input: "x" });
                at = "verify";
                const verified = verifier.verify({ signature });
                result[verifyKey] =
                    `verify returned ${typeof verified === "boolean" ? verified : typeof verified}`;
            } catch (e) {
                result[verifyKey] = fail(at, e);
            }
        };

        for (const name of ["SHA1", "SHA256"]) {
            signAndVerify(`the string '${name}'`, name);
            signAndVerify(`HashAlg.${name}`, certificate.HashAlg[name]);
        }
        signAndVerify(
            "the string 'SHA256' and a missing certificate",
            "SHA256",
            "custcertificate_bps_probe_missing",
        );
        return result;
    },
}));
```

## Results

```json
{
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "sign with HashAlg.SHA1": "THROWS at sign: HASHING_ALGORITHM_IS_NO_LONGER_VALID: SHA1 hashing algorithm is no longer valid",
    "sign with HashAlg.SHA256": "signature string, length 344",
    "sign with the string 'SHA1'": "THROWS at sign: HASHING_ALGORITHM_IS_NO_LONGER_VALID: SHA1 hashing algorithm is no longer valid",
    "sign with the string 'SHA256'": "signature string, length 344",
    "sign with the string 'SHA256' and a missing certificate": "THROWS at createSigner: CERTIFICATE_NOT_FOUND: Certificate 'custcertificate_bps_probe_missing' not found",
    "verify with HashAlg.SHA256": "verify returned undefined",
    "verify with the string 'SHA256'": "verify returned undefined"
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
        "after": 4930,
        "before": 5000
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

`certificate.createSigner` accepts SHA-1, as the string `'SHA1'` and as `HashAlg.SHA1`: the call returns a signer. The failure comes at `sign()`, which throws `HASHING_ALGORITHM_IS_NO_LONGER_VALID: SHA1 hashing algorithm is no longer valid`, the same error `crypto.createHash` and `crypto.createHmac` give ([crypto-hashalg](crypto-hashalg.md), [crypto-api-secret](crypto-api-secret.md)). So SHA-1 signing cannot work with a real certificate, though the type definitions (which comment `HashAlg.SHA1` out) and Oracle's pages (which list SHA256, SHA384 and SHA512) never say it fails; [crypto-hmac-algorithms](crypto-hmac-algorithms.md) found `certificate.HashAlg.SHA1` at runtime.

SHA-256 works both ways: `sign()` gives a 344-character signature string (Base64 of a 2,048-bit RSA signature), and `verify()` with that signature returns `undefined` without throwing, which is how it reports a match. A missing certificate fails at `createSigner` with `CERTIFICATE_NOT_FOUND`.

MD5 was not tried: no source lists it for certificates.

The probe has no expected output: it needs a certificate uploaded by hand, which is gone again.

## Decision

- `noWeakHash` reports `certificate.createSigner` with the string `'SHA1'` (in any case) or `certificate.HashAlg.SHA1` as an `error`. A SHA-1 signer fails at `sign()`, not at the call the rule sees, but every signer exists to `sign`, so the maintainer chose to report the call (2026-12-16, #192). `createVerifier` and MD5 were not tried here and are left alone. Its source comment cites this page.
- No contradiction is recorded: no source claims SHA-1 signing works.
