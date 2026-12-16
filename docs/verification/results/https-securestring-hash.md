# `SecureString.hash` and `hmac` with MD5 and SHA-1, `https.HashAlg`, and `hmac` key types

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-16
- **Method:** deployed RESTlet (the suitescript-verify runner; a writing probe, so it runs in the runner's RESTlet host)
- **Script type:** RESTlet
- **Contradictions settled:** C-040 (with [crypto-api-secret](crypto-api-secret.md)); evidence on C-006 and on the `https.HashAlg` part of C-032
- **Probe:** [verification/probes/https-securestring-hash.js](../../../verification/probes/https-securestring-hash.js)
- **Issue:** [#230](https://github.com/nemchik/biome-plugin-suitescript/issues/230)

The account preference "Execute SuiteScript 2.x Server Scripts as" was 2.0, with "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked; the probe is tagged 2.1 and reported the 2.1 engine. These are the results of the rerun after the probe fix that passes `keyEncoding` with a `SecureString` key; the first run left it out, so every `SecureString`-key case threw `SSS_MISSING_REQD_ARGUMENT: ... options.keyEncoding` and that run became the control case below.

## Test

```js
/**
 * Which hash algorithms do `SecureString.hash` and `SecureString.hmac` accept,
 * which members does `https.HashAlg` have at runtime (Oracle lists SHA256 and
 * SHA512; the type definitions declare the enum without exporting it, C-032),
 * which key types does `hmac` take (Oracle: a `crypto.SecretKey` or an
 * `https.SecureString`; the type definitions: a `SecretKey` only, C-040; a
 * SecureString key is passed with `keyEncoding` UTF_8, which the first run
 * showed it needs, and once without as the control), and
 * which options does `https.createSecretKey` take without a real secret (C-006;
 * the cases that need the API secret are in crypto-api-secret).
 * `@writes` because suitescript-verify 3 classes `N/https` as a writing
 * module; this makes no request and saves nothing.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @contradiction C-006
 * @contradiction C-032
 * @contradiction C-040
 * @rule noWeakHash
 */
define(["N/crypto", "N/https"], (crypto, https) => ({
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
        const steps = (fn) => () => {
            const at = { step: "start" };
            try {
                return fn(at);
            } catch (e) {
                return `THROWS at ${at.step}: ${e.name}: ${redact(e.message)}`;
            }
        };
        // A SecureString's text is never returned: only its type and length, so a
        // call that returns without hashing anything still shows up.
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

        // https.HashAlg at runtime.
        t("typeof https.HashAlg", () => typeof https.HashAlg);
        t("Object.keys(https.HashAlg)", () =>
            Object.keys(https.HashAlg).sort(),
        );
        for (const name of ["MD5", "SHA1", "SHA256", "SHA512"]) {
            t(`https.HashAlg.${name}`, () => String(https.HashAlg[name]));
        }

        // Oracle lists the inputs createSecureString accepts: a {GUID}, a
        // {custsecret...} or a payment token. Is plain text one of them?
        t("createSecureString with plain text", () =>
            shape(https.createSecureString({ input: "probe" })),
        );

        // SecureString.hash with each algorithm, by enum member and by string.
        const hash = (algorithm) =>
            steps((at) => {
                at.step = "createSecureString";
                const s = https.createSecureString({ input: "probe" });
                at.step = "hash";
                return shape(s.hash({ algorithm }));
            });
        for (const name of ["MD5", "SHA1", "SHA256"]) {
            t(`hash with https.HashAlg.${name}`, hash(https.HashAlg?.[name]));
            t(`hash with crypto.HashAlg.${name}`, hash(crypto.HashAlg[name]));
            t(`hash with the string '${name}'`, hash(name));
        }

        // SecureString.hmac: algorithm first, or key first? No key here is real.
        const sampleGuid = "284CFB2D225B1D76FB94D150207E49DF";
        const keys = {
            "a SecretKey from Oracle's sample GUID": () =>
                https.createSecretKey({ guid: sampleGuid }),
            "a SecureString key": () =>
                https.createSecureString({ input: "probe-key" }),
            "a string key": () => "probe-string-key",
            "no key": () => undefined,
        };
        // A SecureString key needs `keyEncoding`: without it hmac threw
        // SSS_MISSING_REQD_ARGUMENT options.keyEncoding at 2026.2 (#228). Oracle's
        // page and the type definitions do not name the option.
        const hmac = (algorithm, makeKey, extra = {}) =>
            steps((at) => {
                at.step = "createSecureString";
                const s = https.createSecureString({ input: "probe" });
                at.step = "key";
                const key = makeKey();
                at.step = "hmac";
                return shape(
                    s.hmac(
                        key === undefined
                            ? { algorithm, ...extra }
                            : { algorithm, key, ...extra },
                    ),
                );
            });
        const keyEncoding = { keyEncoding: https.Encoding.UTF_8 };
        for (const name of ["MD5", "SHA1", "SHA256"]) {
            for (const [keyName, makeKey] of Object.entries(keys)) {
                t(
                    `hmac with the string '${name}' and ${keyName}`,
                    hmac(
                        name,
                        makeKey,
                        keyName === "a SecureString key" ? keyEncoding : {},
                    ),
                );
            }
        }
        t(
            "hmac with the string 'SHA256' and a SecureString key, no keyEncoding",
            hmac("SHA256", keys["a SecureString key"]),
        );

        // https.createSecretKey options that need no real secret (C-006).
        const secretKey = (options) => () => {
            const key = https.createSecretKey(options);
            return `returned ${typeof key}, keys ${JSON.stringify(Object.keys(key ?? {}).sort())}`;
        };
        t("createSecretKey with no options", secretKey({}));
        t("createSecretKey with guid only", secretKey({ guid: sampleGuid }));
        t(
            "createSecretKey with guid and encoding HEX",
            secretKey({ encoding: https.Encoding.HEX, guid: sampleGuid }),
        );
        t(
            "createSecretKey with passwordGuid only",
            secretKey({ passwordGuid: sampleGuid }),
        );
        t(
            "createSecretKey with a missing secret",
            secretKey({ secret: "custsecret_bps_probe_missing" }),
        );
        return result;
    },
}));
```

## Results

```json
{
    "Object.keys(https.HashAlg)": ["MD5", "SHA1", "SHA256", "SHA512"],
    "createSecretKey with a missing secret": "returned object, keys [\"encoding\",\"guid\",\"secret\",\"toJSON\",\"toString\"]",
    "createSecretKey with guid and encoding HEX": "returned object, keys [\"encoding\",\"guid\",\"secret\",\"toJSON\",\"toString\"]",
    "createSecretKey with guid only": "returned object, keys [\"encoding\",\"guid\",\"secret\",\"toJSON\",\"toString\"]",
    "createSecretKey with no options": "THROWS: SSS_MISSING_REQD_ARGUMENT: https.createSecretKey: Missing a required argument: options.guid",
    "createSecretKey with passwordGuid only": "THROWS: SSS_MISSING_REQD_ARGUMENT: https.createSecretKey: Missing a required argument: options.guid",
    "createSecureString with plain text": "returned object, String() length 18",
    "engine": {
        "graal": "undefined",
        "guess": "2.1",
        "promise": "function",
        "toSource": "undefined"
    },
    "hash with crypto.HashAlg.MD5": "returned object, String() length 18",
    "hash with crypto.HashAlg.SHA1": "returned object, String() length 18",
    "hash with crypto.HashAlg.SHA256": "returned object, String() length 18",
    "hash with https.HashAlg.MD5": "returned object, String() length 18",
    "hash with https.HashAlg.SHA1": "returned object, String() length 18",
    "hash with https.HashAlg.SHA256": "returned object, String() length 18",
    "hash with the string 'MD5'": "returned object, String() length 18",
    "hash with the string 'SHA1'": "returned object, String() length 18",
    "hash with the string 'SHA256'": "returned object, String() length 18",
    "hmac with the string 'MD5' and a SecretKey from Oracle's sample GUID": "THROWS at hmac: AN_ERROR_OCCURRED_WHILE_DECRYPT_PASSWORDGUID: An error occurred while decrypting a credential.",
    "hmac with the string 'MD5' and a SecureString key": "returned object, String() length 18",
    "hmac with the string 'MD5' and a string key": "THROWS at hmac: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.key",
    "hmac with the string 'MD5' and no key": "THROWS at hmac: SSS_MISSING_REQD_ARGUMENT: https.SecureString.hmac: Missing a required argument: options.key",
    "hmac with the string 'SHA1' and a SecretKey from Oracle's sample GUID": "THROWS at hmac: AN_ERROR_OCCURRED_WHILE_DECRYPT_PASSWORDGUID: An error occurred while decrypting a credential.",
    "hmac with the string 'SHA1' and a SecureString key": "returned object, String() length 18",
    "hmac with the string 'SHA1' and a string key": "THROWS at hmac: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.key",
    "hmac with the string 'SHA1' and no key": "THROWS at hmac: SSS_MISSING_REQD_ARGUMENT: https.SecureString.hmac: Missing a required argument: options.key",
    "hmac with the string 'SHA256' and a SecretKey from Oracle's sample GUID": "THROWS at hmac: AN_ERROR_OCCURRED_WHILE_DECRYPT_PASSWORDGUID: An error occurred while decrypting a credential.",
    "hmac with the string 'SHA256' and a SecureString key": "returned object, String() length 18",
    "hmac with the string 'SHA256' and a SecureString key, no keyEncoding": "THROWS at hmac: SSS_MISSING_REQD_ARGUMENT: https.SecureString.hmac: Missing a required argument: options.keyEncoding",
    "hmac with the string 'SHA256' and a string key": "THROWS at hmac: SSS_INVALID_TYPE_ARG: You have entered an invalid type argument: options.key",
    "hmac with the string 'SHA256' and no key": "THROWS at hmac: SSS_MISSING_REQD_ARGUMENT: https.SecureString.hmac: Missing a required argument: options.key",
    "https.HashAlg.MD5": "MD5",
    "https.HashAlg.SHA1": "SHA1",
    "https.HashAlg.SHA256": "SHA256",
    "https.HashAlg.SHA512": "SHA512",
    "typeof https.HashAlg": "object"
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

`https.HashAlg` exists at runtime with `MD5`, `SHA1`, `SHA256` and `SHA512`. Oracle's module page lists `SHA256` and `SHA512`; the type definitions declare the enum without exporting it (C-032) and type `SecureString.hash` and `hmac` with `crypto.HashAlg` instead.

`SecureString.hash` returned a `SecureString` for MD5, SHA-1 and SHA-256, by `https.HashAlg` member, `crypto.HashAlg` member or string. Its `String()` is as long as a plain `createSecureString`'s, so the output shows no rejection, but not that the hash is computed either: the value cannot be read in a script.

`SecureString.hmac` checks the key first: no key threw `SSS_MISSING_REQD_ARGUMENT: ... options.key`, a string key threw `SSS_INVALID_TYPE_ARG: ... options.key`, and a `SecretKey` from Oracle's sample GUID threw `AN_ERROR_OCCURRED_WHILE_DECRYPT_PASSWORDGUID` at `hmac`, the same for MD5, SHA-1 and SHA-256. A `SecureString` key with `keyEncoding` UTF_8 returned a `SecureString` for all three; without `keyEncoding` it threw `SSS_MISSING_REQD_ARGUMENT: https.SecureString.hmac: Missing a required argument: options.keyEncoding`. So Oracle's method page is right that a `SecureString` key is accepted (C-040), the type definitions' `SecretKey`-only `key` is too narrow, and neither names the `keyEncoding` it needs. [crypto-api-secret](crypto-api-secret.md) shows `hmac` accepting MD5 and SHA-1 with a real secret key too.

`https.createSecretKey` returns an object for `guid` alone, `guid` with `encoding`, and a missing secret (no error until the key is used); no options or `passwordGuid` alone threw `SSS_MISSING_REQD_ARGUMENT: ... options.guid`. The `guid` and `secret` case needs a real secret and is in [crypto-api-secret](crypto-api-secret.md) (C-006).

## Decision

- `noWeakHash` leaves `SecureString.hash` and `SecureString.hmac` alone: neither rejects MD5 or SHA-1, and `https.HashAlg.MD5` is a valid argument to them.
- C-040 is verified: Oracle's page is right about the `SecureString` key, and the `keyEncoding` it needs is new. No rule depends on it.
- C-032 stays open for its other enums; its `https.HashAlg` part now has a runtime result (four members).
- The type definitions' gaps (`https.HashAlg` not exported and missing `MD5` and `SHA1`, a `SecureString` key and `keyEncoding` in `HmacOptions`) are drafted as an issue for the maintainer's approval.
