# `crypto.createHmac`, ciphers and certificate signers with MD5, SHA-1 and string keys

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Contradictions settled:** none (evidence for `noWeakHash` and `noStringCryptoKey`)
- **Probe:** [verification/probes/crypto-hmac-algorithms.js](../../../verification/probes/crypto-hmac-algorithms.js)
- **Issue:** [#230](https://github.com/nemchik/biome-plugin-suitescript/issues/230)

The account preference "Execute SuiteScript 2.x Server Scripts as" was 2.0, with "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked; the probe is tagged 2.1 and reported the 2.1 engine. No key in this probe is real: the API-secret cases are in [crypto-api-secret](crypto-api-secret.md).

## Test

```js
/**
 * Which hash algorithms do `crypto.createHmac` and the `N/crypto/certificate`
 * methods accept, and what does each check first: the algorithm or the key?
 * crypto-hashalg showed `createHash` rejecting MD5 and SHA-1; this covers the
 * other hash-algorithm APIs that run with no setup, lists the runtime members
 * of `certificate.HashAlg` (Oracle and the type definitions list SHA256, SHA384
 * and SHA512; the type definitions comment out SHA1), and passes a string key
 * to `createCipher`, `createDecipher` and `createHmac` (the OWASP skill's
 * OSCP-027; the type definitions and Oracle require a `crypto.SecretKey`).
 * No key here is real: the API-secret cases are in crypto-api-secret.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @contradiction C-008
 * @rule noWeakHash
 */
define(["N/crypto", "N/crypto/certificate", "N/encode"], (
    crypto,
    certificate,
    encode,
) => ({
    run() {
        const result = {};
        // Error messages may echo a key or a GUID; never let one into the output.
        const redact = (text) =>
            String(text).replace(/[0-9a-f]{16,}/gi, "<HEX>");
        const t = (key, fn) => {
            try {
                result[key] = fn();
            } catch (e) {
                result[key] = `THROWS: ${e.name}: ${redact(e.message)}`;
            }
        };
        // Each step is named, so a THROWS says which call rejected the input.
        const steps = (fn) => () => {
            const at = { step: "start" };
            try {
                return fn(at);
            } catch (e) {
                return `THROWS at ${at.step}: ${e.name}: ${redact(e.message)}`;
            }
        };

        t("engine", () => ({
            graal: typeof Graal,
            guess:
                typeof Object.prototype.toSource === "function"
                    ? "2.0"
                    : typeof Promise === "function"
                      ? "2.1"
                      : "unknown",
            promise: typeof Promise,
            toSource: typeof Object.prototype.toSource,
        }));

        // certificate.HashAlg at runtime.
        t("typeof certificate.HashAlg", () => typeof certificate.HashAlg);
        t("Object.keys(certificate.HashAlg)", () =>
            Object.keys(certificate.HashAlg).sort(),
        );
        for (const name of ["MD5", "SHA1", "SHA256", "SHA384", "SHA512"]) {
            t(`certificate.HashAlg.${name}`, () =>
                String(certificate.HashAlg[name]),
            );
        }

        // A key that is not a real secret: the GUID from Oracle's own sample.
        const sampleGuid = "284CFB2D225B1D76FB94D150207E49DF";
        t("createSecretKey with Oracle's sample GUID", () => {
            const key = crypto.createSecretKey({
                encoding: encode.Encoding.UTF_8,
                guid: sampleGuid,
            });
            return `returned ${typeof key}`;
        });
        const sampleKey = () =>
            crypto.createSecretKey({
                encoding: encode.Encoding.UTF_8,
                guid: sampleGuid,
            });

        // createHmac: algorithm first, or key first?
        const hmac = (algorithm, makeKey) =>
            steps((at) => {
                at.step = "key";
                const key = makeKey();
                at.step = "createHmac";
                const h = crypto.createHmac(
                    key === undefined ? { algorithm } : { algorithm, key },
                );
                at.step = "update";
                h.update({
                    input: "probe",
                    inputEncoding: encode.Encoding.UTF_8,
                });
                at.step = "digest";
                return `digest ${typeof h.digest({ outputEncoding: encode.Encoding.HEX })}`;
            });
        const keys = {
            "a SecretKey from Oracle's sample GUID": sampleKey,
            "a string key": () => "probe-string-key",
            "an empty object key": () => ({}),
            "no key": () => undefined,
        };
        for (const name of ["MD5", "SHA1", "SHA256"]) {
            for (const [keyName, makeKey] of Object.entries(keys)) {
                t(
                    `createHmac with HashAlg.${name} and ${keyName}`,
                    hmac(crypto.HashAlg[name], makeKey),
                );
            }
        }
        t(
            "createHmac with the string 'SHA1' and a string key",
            hmac("SHA1", keys["a string key"]),
        );

        // String keys for the cipher methods (noStringCryptoKey's claim).
        const cipher = (makeKey) =>
            steps((at) => {
                at.step = "key";
                const key = makeKey();
                at.step = "createCipher";
                const c = crypto.createCipher({
                    algorithm: crypto.EncryptionAlg.AES,
                    key,
                });
                at.step = "update";
                c.update({
                    input: "probe",
                    inputEncoding: encode.Encoding.UTF_8,
                });
                at.step = "final";
                const payload = c.final({
                    outputEncoding: encode.Encoding.BASE_64,
                });
                return `ciphertext ${typeof payload.ciphertext}, iv ${typeof payload.iv}`;
            });
        const decipher = (makeKey) =>
            steps((at) => {
                at.step = "key";
                const key = makeKey();
                at.step = "createDecipher";
                const d = crypto.createDecipher({
                    algorithm: crypto.EncryptionAlg.AES,
                    iv: "AAAAAAAAAAAAAAAAAAAAAA==",
                    key,
                });
                at.step = "update";
                d.update({
                    input: "AAAAAAAAAAAAAAAAAAAAAA==",
                    inputEncoding: encode.Encoding.BASE_64,
                });
                at.step = "final";
                return `final ${typeof d.final({ outputEncoding: encode.Encoding.UTF_8 })}`;
            });
        // 16 characters, a valid AES-128 length if the string were used as a key.
        const stringKey = () => "probe-key-16char";
        t("createCipher with a 16-character string key", cipher(stringKey));
        t(
            "createCipher with a SecretKey from Oracle's sample GUID",
            cipher(sampleKey),
        );
        t("createDecipher with a 16-character string key", decipher(stringKey));
        t(
            "createDecipher with a SecretKey from Oracle's sample GUID",
            decipher(sampleKey),
        );

        // certificate methods need a real certificate; a missing one shows whether
        // the algorithm is checked before the certificate is looked up.
        const signer = (algorithm) => () => {
            const s = certificate.createSigner({
                algorithm,
                certId: "custcertificate_probe_missing",
            });
            return `returned ${typeof s}`;
        };
        for (const name of ["MD5", "SHA1", "SHA256"]) {
            t(
                `createSigner with the string '${name}' and a missing certificate`,
                signer(name),
            );
        }
        t(
            "createVerifier with the string 'SHA1' and a missing certificate",
            () =>
                `returned ${typeof certificate.createVerifier({
                    algorithm: "SHA1",
                    certId: "custcertificate_probe_missing",
                })}`,
        );
        return result;
    },
}));
```

## Results

```json
{
    "Object.keys(certificate.HashAlg)": ["SHA1", "SHA256", "SHA384", "SHA512"],
    "certificate.HashAlg.MD5": "undefined",
    "certificate.HashAlg.SHA1": "SHA1",
    "certificate.HashAlg.SHA256": "SHA256",
    "certificate.HashAlg.SHA384": "SHA384",
    "certificate.HashAlg.SHA512": "SHA512",
    "createCipher with a 16-character string key": "THROWS at createCipher: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
    "createCipher with a SecretKey from Oracle's sample GUID": "THROWS at final: AN_ERROR_OCCURRED_WHILE_DECRYPT_PASSWORDGUID: An error occurred while decrypting a credential.",
    "createDecipher with a 16-character string key": "THROWS at createDecipher: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
    "createDecipher with a SecretKey from Oracle's sample GUID": "THROWS at final: AN_ERROR_OCCURRED_WHILE_DECRYPT_PASSWORDGUID: An error occurred while decrypting a credential.",
    "createHmac with HashAlg.MD5 and a SecretKey from Oracle's sample GUID": "THROWS at createHmac: HASHING_ALGORITHM_IS_NO_LONGER_VALID: MD5 hashing algorithm is no longer valid",
    "createHmac with HashAlg.MD5 and a string key": "THROWS at createHmac: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
    "createHmac with HashAlg.MD5 and an empty object key": "THROWS at createHmac: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
    "createHmac with HashAlg.MD5 and no key": "THROWS at createHmac: SSS_MISSING_REQD_ARGUMENT: crypto.createHmac: Missing a required argument: options.key",
    "createHmac with HashAlg.SHA1 and a SecretKey from Oracle's sample GUID": "THROWS at createHmac: HASHING_ALGORITHM_IS_NO_LONGER_VALID: SHA1 hashing algorithm is no longer valid",
    "createHmac with HashAlg.SHA1 and a string key": "THROWS at createHmac: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
    "createHmac with HashAlg.SHA1 and an empty object key": "THROWS at createHmac: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
    "createHmac with HashAlg.SHA1 and no key": "THROWS at createHmac: SSS_MISSING_REQD_ARGUMENT: crypto.createHmac: Missing a required argument: options.key",
    "createHmac with HashAlg.SHA256 and a SecretKey from Oracle's sample GUID": "THROWS at digest: AN_ERROR_OCCURRED_WHILE_DECRYPT_PASSWORDGUID: An error occurred while decrypting a credential.",
    "createHmac with HashAlg.SHA256 and a string key": "THROWS at createHmac: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
    "createHmac with HashAlg.SHA256 and an empty object key": "THROWS at createHmac: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
    "createHmac with HashAlg.SHA256 and no key": "THROWS at createHmac: SSS_MISSING_REQD_ARGUMENT: crypto.createHmac: Missing a required argument: options.key",
    "createHmac with the string 'SHA1' and a string key": "THROWS at createHmac: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
    "createSecretKey with Oracle's sample GUID": "returned object",
    "createSigner with the string 'MD5' and a missing certificate": "THROWS: INVALID_ALGORITHM: Invalid algorithm: MD5",
    "createSigner with the string 'SHA1' and a missing certificate": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Certificate access' permission to access this page. Please contact your account administrator.",
    "createSigner with the string 'SHA256' and a missing certificate": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Certificate access' permission to access this page. Please contact your account administrator.",
    "createVerifier with the string 'SHA1' and a missing certificate": "THROWS: INSUFFICIENT_PERMISSION: Permission Violation: You need  the 'Lists -> Certificate access' permission to access this page. Please contact your account administrator.",
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "typeof certificate.HashAlg": "object"
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4970,
        "before": 5000
    }
}
```

## Explanation

`crypto.createHmac` checks a missing key first, then the key's type, then the algorithm:

- With no key, every algorithm threw `SSS_MISSING_REQD_ARGUMENT: ... options.key`.
- With a string key or `{}`, every algorithm threw `UNEXPECTED_ERROR` at `createHmac`, MD5 and SHA-1 included. The string `'SHA1'` was only tried with a string key, so it says nothing about the string form of the algorithm.
- With a `crypto.SecretKey` (from Oracle's public sample GUID), `HashAlg.MD5` and `HashAlg.SHA1` threw `HASHING_ALGORITHM_IS_NO_LONGER_VALID` at `createHmac`, before the key was decrypted, while `HashAlg.SHA256` got through and failed only at `digest`, when the sample GUID could not be decrypted. [crypto-api-secret](crypto-api-secret.md) shows the same rejection with a real secret, and SHA-256 working.

`createCipher` and `createDecipher` threw `UNEXPECTED_ERROR` at creation with a string key; with a `SecretKey` they got to `final` (and failed there on the sample GUID). So a string key never works in any of the three calls: the OWASP skill's recommendation (OSCP-027) also matches what the runtime does.

`certificate.HashAlg` has `SHA1`, `SHA256`, `SHA384` and `SHA512` at runtime, and no `MD5`. The type definitions comment out `SHA1` (`@hitc/netsuite-types` 2026.2.11, `N/crypto/certificate.d.ts`), so they miss a member that exists. `certificate.createSigner` with `'MD5'` threw `INVALID_ALGORITHM` before looking for the certificate; with `'SHA1'` or `'SHA256'`, and `createVerifier` with `'SHA1'`, it got past the algorithm and threw `INSUFFICIENT_PERMISSION` for Lists > Certificate Access, which the runner's role does not have. So the signer does not reject SHA-1 up front; whether signing with SHA-1 succeeds needs a certificate and that permission, and is unverified. Later: [certificate-signing](certificate-signing.md) settled it: `sign()` rejects SHA-1.

## Decision

- `noWeakHash` reports `crypto.createHmac` with `HashAlg.MD5` or `HashAlg.SHA1`: the call cannot run. It does not report `createHmac` with the string `'MD5'` or `'SHA1'`, which no run has tried with a `SecretKey`; a probe case passing the string form with a real secret key would settle it. Later: [crypto-api-secret](crypto-api-secret.md) tried the string form with a real secret, and `noWeakHash` now reports it.
- The certificate and PGP signing APIs stay outside `noWeakHash`, as the spec says: SHA-1 passes the algorithm check, and nothing here shows a signature failing. Later: [certificate-signing](certificate-signing.md) showed `sign()` failing with SHA-1, and `noWeakHash` now reports `certificate.createSigner` with SHA-1; PGP signing stays outside it.
- `noStringCryptoKey`'s source comment cites the string-key failure. The rule stays `error` in `recommended`.
- The missing `certificate.HashAlg.SHA1` is drafted as a type definitions issue for the maintainer's approval.
