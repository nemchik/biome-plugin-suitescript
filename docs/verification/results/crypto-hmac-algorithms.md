# `crypto.createHmac`, the cipher methods and `certificate.HashAlg`: algorithms and key types

**Not run yet.** The probe is written for the 1.0 batch (#226) and runs after the maintainer's deploy (#228). `run --draft` never writes over an existing page, so after the run, fill in the Test, Results, Explanation and Decision sections by hand from the probe and its output, and set the date.

- **NetSuite version:** 2026.2 (the sandbox's version when the probe was written; confirm at the run)
- **Account type:** sandbox
- **Date:** not run yet
- **Method:** deployed RESTlet (the verification runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/crypto-hmac-algorithms.js](../../../verification/probes/crypto-hmac-algorithms.js)
- **Contradictions settled:** none yet (extends C-008, which [crypto-hashalg](crypto-hashalg.md) settled for `createHash`)
- **Issue:** [#226](https://github.com/nemchik/biome-plugin-suitescript/issues/226)
- **Type definitions repo:** [crypto-hashalg](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/47f906986ddf44e251ca91c10fdddeb88bb54a57/verification/results/crypto-hashalg.md) tested `createHash` only and left `createHmac` untested

## Test

The probe, [verification/probes/crypto-hmac-algorithms.js](../../../verification/probes/crypto-hmac-algorithms.js). It needs no setup: no key in it is real. It reports:

- `engine`: the script's `apiVersion`, `typeof Graal` (GraalJS, the 2.1 engine, is expected to define it) and `typeof globalThis`;
- the runtime members of `certificate.HashAlg`;
- `crypto.createHmac` with `HashAlg.MD5`, `SHA1` and `SHA256`, each with no key, a string key, an empty object and a `SecretKey` made from the GUID in Oracle's own sample, naming the step that threw, so the output shows whether the algorithm or the key is checked first;
- `crypto.createCipher` and `createDecipher` (AES) with a 16-character string key and with the sample-GUID `SecretKey` (the string-key half of `noStringCryptoKey`; the control with a real key is in [crypto-api-secret](crypto-api-secret.md));
- `certificate.createSigner` with `MD5`, `SHA1` and `SHA256`, and `createVerifier` with `SHA1`, all on a certificate that does not exist, to show whether the algorithm is checked before the certificate lookup.

## Results

Not run yet.

## Explanation

Not run yet. What each outcome would mean:

- `createHmac` throwing `HASHING_ALGORITHM_IS_NO_LONGER_VALID` for MD5 and SHA-1 whatever the key means the algorithm is checked first, and `noWeakHash` can report those calls as code that cannot run, as it will for `createHash`.
- A string key rejected at `createHmac`, `createCipher` or `createDecipher` means a string key never works, so `noStringCryptoKey` reports code that cannot run, not only a weak practice.
- `certificate.HashAlg` holding `SHA1` (the type definitions comment it out) or `createSigner` rejecting SHA-1 before the certificate lookup tells `noWeakHash` whether to report `certificate.HashAlg.SHA1`.

## Decision

None until the probe runs.
