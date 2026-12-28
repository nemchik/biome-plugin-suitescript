# `crypto.createDecipher` without `iv` returns a decipher that cannot decrypt

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-27
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/crypto-decipher-without-iv.js](../../../verification/probes/crypto-decipher-without-iv.js)
- **Contradictions settled:** none new; more evidence on C-066 (`iv`)
- **Issue:** [#347](https://github.com/nemchik/biome-plugin-suitescript/issues/347)

**Setup.** The probe uses the API secret `custsecret_bps_crypto_probe` of [crypto-api-secret](crypto-api-secret.md), with **Allow For All Scripts** on. Earlier runs the same day ended in `AN_ERROR_OCCURRED_WHILE_DECRYPT_SECRET` before anything was encrypted, so they say nothing about `iv`. The results below are the first run that could read the secret. There is no `.expect.json`, because the probe gives this output only while the secret is open to all scripts.

## Test

```js
/**
 * Does decrypting work when `crypto.createDecipher` got no `iv` (#347)? The type
 * definitions and Oracle's page require it. require-options-missing-more showed that
 * the call itself is accepted without it, but never decrypted anything.
 *
 * Encrypts a known text with AES and a real key, then decrypts it with the right
 * `iv` (the control), without `iv`, with `iv: undefined` and with a wrong `iv`. The
 * text is four blocks long, because with block chaining a wrong `iv` spoils only the
 * first 16 bytes. Each case says whether the first block and the rest match.
 *
 * Needs the API secret `custsecret_bps_crypto_probe`, set up as crypto-api-secret
 * says: the maintainer turns on Allow For All Scripts for the run and off again
 * afterwards. Nothing derived from the secret is returned: only lengths, error names
 * and whether the known text came back.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule requireOptions
 */
define(["N/crypto", "N/encode"], (crypto, encode) => ({
    run() {
        const text =
            "probe-block-0001probe-block-0002probe-block-0003probe-0004";
        const result = {};
        // Error messages may echo a key; never let one into the output.
        const redact = (value) =>
            String(value).replace(/[0-9a-f]{16,}/gi, "<HEX>");
        const attempt = (fn) => {
            const at = { step: "start" };
            try {
                return fn(at);
            } catch (e) {
                return `THROWS at ${at.step}: ${e.name}: ${redact(e.message)}`;
            }
        };

        const algorithm = crypto.EncryptionAlg.AES;
        let key;
        let payload;
        result.encrypt = attempt((at) => {
            at.step = "createSecretKey";
            key = crypto.createSecretKey({
                encoding: encode.Encoding.UTF_8,
                secret: "custsecret_bps_crypto_probe",
            });
            at.step = "createCipher";
            const cipher = crypto.createCipher({ algorithm, key });
            at.step = "update";
            cipher.update({
                input: text,
                inputEncoding: encode.Encoding.UTF_8,
            });
            at.step = "final";
            payload = cipher.final({ outputEncoding: encode.Encoding.HEX });
            return `encrypted, iv length ${String(payload.iv).length}`;
        });
        if (!payload) {
            return {
                ...result,
                decrypt: "INCONCLUSIVE: nothing was encrypted",
            };
        }

        const decrypt = (options) =>
            attempt((at) => {
                at.step = "createDecipher";
                const decipher = crypto.createDecipher({
                    algorithm,
                    key,
                    ...options,
                });
                at.step = "update";
                decipher.update({
                    input: payload.ciphertext,
                    inputEncoding: encode.Encoding.HEX,
                });
                at.step = "final";
                const clear = decipher.final({
                    outputEncoding: encode.Encoding.UTF_8,
                });
                if (clear === text) {
                    return "decrypted: the whole text matches";
                }
                return `decrypted, first block matches: ${String(clear).startsWith(text.slice(0, 16))}, the rest matches: ${String(clear).endsWith(text.slice(16))}`;
            });

        result.decrypt = {
            "with a wrong iv": decrypt({
                iv: "00000000000000000000000000000000",
            }),
            "with iv: undefined": decrypt({ iv: undefined }),
            "with the right iv (control)": decrypt({ iv: payload.iv }),
            "without iv": decrypt({}),
        };
        return result;
    },
}));
```

## Results

```json
{
    "decrypt": {
        "with a wrong iv": "decrypted, first block matches: false, the rest matches: true",
        "with iv: undefined": "THROWS at final: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred",
        "with the right iv (control)": "decrypted: the whole text matches",
        "without iv": "THROWS at final: UNEXPECTED_ERROR: An unexpected SuiteScript error has occurred"
    },
    "encrypt": "encrypted, iv length 32"
}
```

## Explanation

- With the right `iv` the whole text came back, so the key, the ciphertext and the calls are good.
- Without `iv`, and with `iv: undefined`, `createDecipher` and `update` returned, and `final` threw `UNEXPECTED_ERROR`. The message does not name `iv`.
- With a wrong `iv` nothing threw: the first 16 bytes came back wrong and the rest right.

[require-options-missing-more](require-options-missing-more.md) had shown only that `createDecipher` itself accepts a call without `iv`. Tested with AES and the default padding; other settings were not tried.

## Decision

`iv` is needed in practice, as the type definitions and [Oracle's page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_4358650886.html) say. So [`requireOptions`](../../rules/requireOptions.md) is right to report a `createDecipher` call without it: the call returns, but nothing can be decrypted with the result.
