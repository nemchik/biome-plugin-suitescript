# Crypto calls with a real API secret, and `createSecretKey` options

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the suitescript-verify runner; a writing probe, so it runs in the runner's RESTlet host)
- **Script type:** RESTlet
- **Contradictions settled:** C-006; C-040 together with [https-securestring-hash](https-securestring-hash.md)
- **Probe:** [verification/probes/crypto-api-secret.js](../../../verification/probes/crypto-api-secret.js)
- **Issue:** [#230](https://github.com/nemchik/biome-plugin-suitescript/issues/230)

The account preference "Execute SuiteScript 2.x Server Scripts as" was 2.0, with "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked; the probe is tagged 2.1 and reported the 2.1 engine.

**Setup.** The maintainer created the API secret `custsecret_bps_crypto_probe` by hand: a throwaway value of 32 random hex characters, restricted to an invalid domain, not available to SuiteApps. The probe ran four times, the first before a probe fix that added `keyEncoding` to the `SecureString`-key cases, the others on the fixed probe:

1. The first run and the first rerun: the secret restricted to the script `customscript_suitescript_verify_rh` (the RESTlet host), as the probe's header asks.
2. The second rerun: restricted to `customscript_suitescript_verify_rh` and `customscript_suitescript_verify_sl` (the slot that forwards to the host).
3. The third rerun: with **Allow For All Scripts** on (the domain still restricted).

Until the third rerun, every call that had to decrypt the secret threw `AN_ERROR_OCCURRED_WHILE_DECRYPT_SECRET`, exactly like the missing-secret control. The third rerun decrypted it. So the script restriction was the blocker: restricting the secret to the runner's host and slot is not enough for a probe, and which script id the check uses is still unknown (a thing to investigate; see [automation.md](../automation.md), Lessons). Afterwards the maintainer turned Allow For All Scripts off again and restored the restriction. The cases that never decrypt the secret (`createHmac` with MD5 or SHA-1, the `createSecretKey` options, a string key) gave the same results in every run.

4. The second probe batch (#192, 2026-12-16): the probe gained `createHmac` with the algorithm as a plain string (`'MD5'`, `'SHA1'`, `'SHA256'`) beside the `HashAlg` members, and ran once more with **Allow For All Scripts** on for the run, then off again with the restriction restored. The results below are this run's; every case the earlier runs had gave the same result as the third rerun.

## Test

```js
/**
 * What works with a real API secret? `crypto.createHmac` and
 * `SecureString.hmac` with MD5, SHA-1 and SHA-256 (for `createHmac`, as
 * `HashAlg` members and as plain strings); a `crypto.SecretKey` from
 * `secret`, from `guid` and `secret` together and from the `passwordGuid`
 * option the `crypto.createSecretKey` page names but does not list;
 * `https.createSecretKey` with each option (C-006, #71 part 2); an AES cipher
 * with a real key beside a string key (the OWASP skill's OSCP-027); and a
 * `SecureString` key from a `{custsecret...}` input (C-040), passed with
 * `keyEncoding`, which the first run showed it needs.
 *
 * Needs the API secret `custsecret_bps_crypto_probe`, which the maintainer
 * creates by hand (Setup > Company > Preferences > API Secrets; an agent never
 * does): a throwaway password of 32 random hex characters (a valid AES key
 * length that decodes as HEX and as UTF_8), restricted to an invalid domain,
 * not available to SuiteApps. A restriction to the runner's scripts left it
 * undecryptable (automation.md, Lessons), so turn on Allow For All Scripts for
 * the run and off again afterwards; a change to the secret needs no deploy.
 * Nothing derived from the secret is returned: only types, lengths and
 * whether a round trip matched. `@writes` because suitescript-verify 3
 * classes `N/https` as a writing module; this makes no request and saves
 * nothing.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @contradiction C-006
 * @contradiction C-040
 * @rule noWeakHash
 * @rule noSecretKeyGuidAndSecret
 */
define(["N/crypto", "N/encode", "N/https"], (crypto, encode, https) => ({
    run() {
        const secret = "custsecret_bps_crypto_probe";
        const missing = "custsecret_bps_probe_missing";
        const sampleGuid = "284CFB2D225B1D76FB94D150207E49DF";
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
        const steps = (fn) => () => {
            const at = { step: "start" };
            try {
                return fn(at);
            } catch (e) {
                return `THROWS at ${at.step}: ${e.name}: ${redact(e.message)}`;
            }
        };
        const describe = (key) =>
            `returned ${typeof key}, keys ${JSON.stringify(Object.keys(key ?? {}).sort())}`;
        const shape = (value) =>
            `returned ${typeof value}, String() length ${String(value).length}`;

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

        // crypto.createSecretKey options.
        const cryptoKey = (options) => () =>
            describe(crypto.createSecretKey(options));
        t(
            "crypto.createSecretKey with secret",
            cryptoKey({ encoding: encode.Encoding.UTF_8, secret }),
        );
        t(
            "crypto.createSecretKey with secret: .secret is the script id",
            () => {
                const key = crypto.createSecretKey({
                    encoding: encode.Encoding.UTF_8,
                    secret,
                });
                return key.secret === secret;
            },
        );
        t(
            "crypto.createSecretKey with guid and secret",
            cryptoKey({
                encoding: encode.Encoding.UTF_8,
                guid: sampleGuid,
                secret,
            }),
        );
        t(
            "crypto.createSecretKey with passwordGuid only",
            cryptoKey({
                encoding: encode.Encoding.UTF_8,
                passwordGuid: sampleGuid,
            }),
        );
        t(
            "crypto.createSecretKey with secret and passwordGuid",
            cryptoKey({
                encoding: encode.Encoding.UTF_8,
                passwordGuid: sampleGuid,
                secret,
            }),
        );
        const realKey = () =>
            crypto.createSecretKey({ encoding: encode.Encoding.UTF_8, secret });
        const missingKey = () =>
            crypto.createSecretKey({
                encoding: encode.Encoding.UTF_8,
                secret: missing,
            });

        // crypto.createHmac with a real key.
        const hmac = (algorithm, makeKey) =>
            steps((at) => {
                at.step = "key";
                const key = makeKey();
                at.step = "createHmac";
                const h = crypto.createHmac({ algorithm, key });
                at.step = "update";
                h.update({
                    input: "probe",
                    inputEncoding: encode.Encoding.UTF_8,
                });
                at.step = "digest";
                const digest = h.digest({
                    outputEncoding: encode.Encoding.HEX,
                });
                return `digest ${typeof digest}, length ${digest.length}`;
            });
        for (const name of ["MD5", "SHA1", "SHA256", "SHA512"]) {
            t(
                `createHmac with HashAlg.${name} and the secret`,
                hmac(crypto.HashAlg[name], realKey),
            );
        }
        // The algorithm as a plain string (#230): crypto-hmac-algorithms tried
        // 'SHA1' only with a string key, which createHmac refused before it
        // checked the algorithm. The HashAlg cases above are the controls.
        for (const name of ["MD5", "SHA1", "SHA256"]) {
            t(
                `createHmac with the string '${name}' and the secret`,
                hmac(name, realKey),
            );
        }
        t(
            "createHmac with HashAlg.SHA256 and a missing secret",
            hmac(crypto.HashAlg.SHA256, missingKey),
        );
        t(
            "createHmac with HashAlg.SHA256 and a key from https.createSecretKey",
            hmac(crypto.HashAlg.SHA256, () =>
                https.createSecretKey({ secret }),
            ),
        );

        // AES with the real key (the control) and with a string key.
        const roundTrip = (makeKey) =>
            steps((at) => {
                at.step = "key";
                const key = makeKey();
                at.step = "createCipher";
                const c = crypto.createCipher({
                    algorithm: crypto.EncryptionAlg.AES,
                    key,
                });
                at.step = "cipher update";
                c.update({
                    input: "probe",
                    inputEncoding: encode.Encoding.UTF_8,
                });
                at.step = "cipher final";
                const payload = c.final({
                    outputEncoding: encode.Encoding.BASE_64,
                });
                at.step = "createDecipher";
                const d = crypto.createDecipher({
                    algorithm: crypto.EncryptionAlg.AES,
                    iv: payload.iv,
                    key,
                });
                at.step = "decipher update";
                d.update({
                    input: payload.ciphertext,
                    inputEncoding: encode.Encoding.BASE_64,
                });
                at.step = "decipher final";
                const clear = d.final({
                    outputEncoding: encode.Encoding.UTF_8,
                });
                return `round trip matched: ${clear === "probe"}`;
            });
        t("AES round trip with the secret", roundTrip(realKey));
        t(
            "AES round trip with a 32-character string key",
            roundTrip(() => "probe-string-key-32-characters!!"),
        );

        // https.createSecretKey options with a real secret (C-006, #71 part 2).
        const httpsKey = (options) => () =>
            describe(https.createSecretKey(options));
        t("https.createSecretKey with secret", httpsKey({ secret }));
        t(
            "https.createSecretKey with secret and encoding UTF_8",
            httpsKey({ encoding: https.Encoding.UTF_8, secret }),
        );
        t(
            "https.createSecretKey with guid and secret",
            httpsKey({ guid: sampleGuid, secret }),
        );

        // SecureString.hmac with a real key, and with a SecureString key.
        // A SecureString key needs `keyEncoding`: without it hmac threw
        // SSS_MISSING_REQD_ARGUMENT options.keyEncoding at 2026.2 (#228). The
        // secret is 32 hex characters, so UTF_8 and HEX both decode it.
        const secureHmac = (algorithm, makeKey, extra = {}) =>
            steps((at) => {
                at.step = "createSecureString";
                const s = https.createSecureString({ input: "probe" });
                at.step = "key";
                const key = makeKey();
                at.step = "hmac";
                return shape(s.hmac({ algorithm, key, ...extra }));
            });
        const keys = {
            "a SecureString of the secret": () =>
                https.createSecureString({ input: `{${secret}}` }),
            "crypto.createSecretKey with the secret": realKey,
            "https.createSecretKey with the secret": () =>
                https.createSecretKey({ secret }),
        };
        for (const name of ["MD5", "SHA1", "SHA256"]) {
            for (const [keyName, makeKey] of Object.entries(keys)) {
                t(
                    `hmac with the string '${name}' and ${keyName}`,
                    secureHmac(
                        name,
                        makeKey,
                        keyName === "a SecureString of the secret"
                            ? { keyEncoding: https.Encoding.UTF_8 }
                            : {},
                    ),
                );
            }
        }
        t(
            "hmac with the string 'SHA256' and a SecureString of the secret, keyEncoding HEX",
            secureHmac("SHA256", keys["a SecureString of the secret"], {
                keyEncoding: https.Encoding.HEX,
            }),
        );
        t(
            "hmac with the string 'SHA256' and a SecureString of the secret, no keyEncoding",
            secureHmac("SHA256", keys["a SecureString of the secret"]),
        );
        t(
            "hash of a SecureString of the secret with the string 'SHA256'",
            steps((at) => {
                at.step = "createSecureString";
                const s = https.createSecureString({ input: `{${secret}}` });
                at.step = "hash";
                return shape(s.hash({ algorithm: "SHA256" }));
            }),
        );
        t(
            "hash of a SecureString of a missing secret with the string 'SHA256'",
            steps((at) => {
                at.step = "createSecureString";
                const s = https.createSecureString({ input: `{${missing}}` });
                at.step = "hash";
                return shape(s.hash({ algorithm: "SHA256" }));
            }),
        );
        return result;
    },
}));
```

## Results

```json
{
    "AES round trip with a 32-character string key": "THROWS at createCipher: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
    "AES round trip with the secret": "round trip matched: true",
    "createHmac with HashAlg.MD5 and the secret": "THROWS at createHmac: HASHING_ALGORITHM_IS_NO_LONGER_VALID: MD5 hashing algorithm is no longer valid",
    "createHmac with HashAlg.SHA1 and the secret": "THROWS at createHmac: HASHING_ALGORITHM_IS_NO_LONGER_VALID: SHA1 hashing algorithm is no longer valid",
    "createHmac with HashAlg.SHA256 and a key from https.createSecretKey": "digest string, length 64",
    "createHmac with HashAlg.SHA256 and a missing secret": "THROWS at digest: AN_ERROR_OCCURRED_WHILE_DECRYPT_SECRET: An error occurred while decrypting a secret.",
    "createHmac with HashAlg.SHA256 and the secret": "digest string, length 64",
    "createHmac with HashAlg.SHA512 and the secret": "digest string, length 128",
    "createHmac with the string 'MD5' and the secret": "THROWS at createHmac: HASHING_ALGORITHM_IS_NO_LONGER_VALID: MD5 hashing algorithm is no longer valid",
    "createHmac with the string 'SHA1' and the secret": "THROWS at createHmac: HASHING_ALGORITHM_IS_NO_LONGER_VALID: SHA1 hashing algorithm is no longer valid",
    "createHmac with the string 'SHA256' and the secret": "digest string, length 64",
    "crypto.createSecretKey with guid and secret": "THROWS: MUTUALLY_EXCLUSIVE_ARGUMENTS: Can't use mutually exclusive arguments.",
    "crypto.createSecretKey with passwordGuid only": "THROWS: SSS_MISSING_REQD_ARGUMENT: crypto.createSecretKey: Missing a required argument: options.guid",
    "crypto.createSecretKey with secret": "returned object, keys [\"encoding\",\"guid\",\"secret\",\"toJSON\",\"toString\"]",
    "crypto.createSecretKey with secret and passwordGuid": "returned object, keys [\"encoding\",\"guid\",\"secret\",\"toJSON\",\"toString\"]",
    "crypto.createSecretKey with secret: .secret is the script id": true,
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "hash of a SecureString of a missing secret with the string 'SHA256'": "returned object, String() length 18",
    "hash of a SecureString of the secret with the string 'SHA256'": "returned object, String() length 18",
    "hmac with the string 'MD5' and a SecureString of the secret": "returned object, String() length 18",
    "hmac with the string 'MD5' and crypto.createSecretKey with the secret": "returned object, String() length 18",
    "hmac with the string 'MD5' and https.createSecretKey with the secret": "returned object, String() length 18",
    "hmac with the string 'SHA1' and a SecureString of the secret": "returned object, String() length 18",
    "hmac with the string 'SHA1' and crypto.createSecretKey with the secret": "returned object, String() length 18",
    "hmac with the string 'SHA1' and https.createSecretKey with the secret": "returned object, String() length 18",
    "hmac with the string 'SHA256' and a SecureString of the secret": "returned object, String() length 18",
    "hmac with the string 'SHA256' and a SecureString of the secret, keyEncoding HEX": "returned object, String() length 18",
    "hmac with the string 'SHA256' and a SecureString of the secret, no keyEncoding": "THROWS at hmac: SSS_MISSING_REQD_ARGUMENT: https.SecureString.hmac: Missing a required argument: options.keyEncoding",
    "hmac with the string 'SHA256' and crypto.createSecretKey with the secret": "returned object, String() length 18",
    "hmac with the string 'SHA256' and https.createSecretKey with the secret": "returned object, String() length 18",
    "https.createSecretKey with guid and secret": "THROWS: MUTUALLY_EXCLUSIVE_ARGUMENTS: Can't use mutually exclusive arguments.",
    "https.createSecretKey with secret": "returned object, keys [\"encoding\",\"guid\",\"secret\",\"toJSON\",\"toString\"]",
    "https.createSecretKey with secret and encoding UTF_8": "returned object, keys [\"encoding\",\"guid\",\"secret\",\"toJSON\",\"toString\"]"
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
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

The probe has no expected output: its result depends on how the secret is set up, which changed between runs and is now restricted again.

**With a working secret** (the third rerun), the secret behaves as Oracle documents: an AES round trip matched, `createHmac` with `HashAlg.SHA256` and `SHA512` gave a 64- and a 128-character hex digest, and a key from `https.createSecretKey({ secret })` works with `crypto.createHmac`. A missing secret fails only at `digest` (`AN_ERROR_OCCURRED_WHILE_DECRYPT_SECRET`): the key is decrypted lazily.

**MD5 and SHA-1.** `crypto.createHmac` with `HashAlg.MD5` or `HashAlg.SHA1` threw `HASHING_ALGORITHM_IS_NO_LONGER_VALID` at `createHmac` with the real key, as with the sample GUID in [crypto-hmac-algorithms](crypto-hmac-algorithms.md). The plain strings `'MD5'` and `'SHA1'` threw the same at `createHmac`, and the string `'SHA256'` gave the same 64-character digest as `HashAlg.SHA256`: `createHmac` reads the string and the member alike. `SecureString.hmac` did not reject them: with the string `'MD5'`, `'SHA1'` or `'SHA256'`, and a key from `crypto.createSecretKey`, `https.createSecretKey` or a `SecureString` of the secret, every call returned a `SecureString`. A `SecretKey` is decrypted eagerly by `hmac` (the sample GUID throws at `hmac` in [https-securestring-hash](https-securestring-hash.md)), so these calls did use the real key with MD5 and SHA-1.

**`createSecretKey` options (C-006).** Both `crypto.createSecretKey` and `https.createSecretKey` threw `MUTUALLY_EXCLUSIVE_ARGUMENTS` for `guid` and `secret` together, as Oracle's `https.createSecretKey` page says ("You cannot use both the options.guid parameter and secret parameter in combination"). Each works alone, with or without `encoding`. `passwordGuid` is not a substitute for `guid`: alone it threw `SSS_MISSING_REQD_ARGUMENT: ... options.guid`, and beside `secret` it was ignored (no error). The key from `secret` carries the secret's script id in `.secret`. The page's sample today passes only `guid` and `encoding`, both listed options.

**`SecureString.hmac` keys (C-040).** A `SecureString` key works, as Oracle's method page says and the type definitions (a `SecretKey` only) do not allow, but only with `keyEncoding`: without it, `SSS_MISSING_REQD_ARGUMENT: https.SecureString.hmac: Missing a required argument: options.keyEncoding`. `keyEncoding` HEX and UTF_8 both work (the HEX `UNEXPECTED_ERROR` in the second rerun came from the restriction). A `SecretKey` key needs no `keyEncoding`. Neither Oracle's page nor the type definitions name `keyEncoding`.

**String keys.** AES with a 32-character string key threw `UNEXPECTED_ERROR` at `createCipher`, even though the same value works as a secret: a string key is refused, not just insecure.

## Decision

- C-006 is verified: `guid` and `secret` together throw, in `https.createSecretKey` and in `crypto.createSecretKey`. `noSecretKeyGuidAndSecret` stays `error` in `recommended`, and reports `crypto.createSecretKey` as well as `https.createSecretKey` (#192, maintainer decision q3).
- C-040 is verified (with [https-securestring-hash](https-securestring-hash.md)): `SecureString.hmac` takes a `SecretKey` or a `SecureString`, and a `SecureString` key needs `keyEncoding`. No rule depends on it.
- `noWeakHash` reports `crypto.createHmac` with MD5 or SHA-1 as a `HashAlg` member or as the string `'MD5'` or `'SHA1'` (#192, maintainer decision q2), and leaves `SecureString.hmac` alone: it accepts both.
- `noStringCryptoKey`'s source comment cites the string-key failure.
- The type definitions' gaps (a `SecureString` key and `keyEncoding` in `HmacOptions`) are drafted as an issue for the maintainer's approval.
