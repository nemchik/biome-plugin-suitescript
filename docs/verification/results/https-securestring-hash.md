# `https.HashAlg`, `SecureString.hash` and `hmac`, and `https.createSecretKey` without a secret

**Not run yet.** The probe is written for the 1.0 batch (#226) and runs after the maintainer's deploy (#228). `run --draft` never writes over an existing page, so after the run, fill in the Test, Results, Explanation and Decision sections by hand from the probe and its output, and set the date.

- **NetSuite version:** 2026.2 (the sandbox's version when the probe was written; confirm at the run)
- **Account type:** sandbox
- **Date:** not run yet
- **Method:** deployed RESTlet (the verification runner; a writing probe, so it runs in the RESTlet host)
- **Script type:** RESTlet
- **Probe:** [verification/probes/https-securestring-hash.js](../../../verification/probes/https-securestring-hash.js)
- **Contradictions settled:** none yet (tests C-006, C-032 for `https.HashAlg`, and C-040)
- **Issue:** [#226](https://github.com/nemchik/biome-plugin-suitescript/issues/226), [#71](https://github.com/nemchik/biome-plugin-suitescript/issues/71) part 2

## Test

The probe, [verification/probes/https-securestring-hash.js](../../../verification/probes/https-securestring-hash.js). It needs no setup: no key in it is real. It declares `@writes` only because suitescript-verify 3 classes `N/https` as a writing module; it sends no request and saves nothing. It reports:

- `engine`: the script's `apiVersion`, `typeof Graal` and `typeof globalThis`;
- the runtime members of `https.HashAlg` (Oracle lists `SHA256` and `SHA512`; the type definitions declare the enum without exporting it, C-032);
- whether `https.createSecureString` takes plain text (Oracle lists the inputs it accepts: a `{GUID}`, a `{custsecret...}` or a payment token);
- `SecureString.hash` with MD5, SHA-1 and SHA-256, by `https.HashAlg` member, by `crypto.HashAlg` member and by string. The result's text is never returned, only its type and the length of `String(result)`, so a call that returns without hashing shows up too;
- `SecureString.hmac` with MD5, SHA-1 and SHA-256, each with no key, a string key, a `SecureString` key (Oracle allows one; the type definitions do not, C-040) and a `SecretKey` from the GUID in Oracle's sample, naming the step that threw;
- `https.createSecretKey` with no options, `guid` only, `guid` and `encoding`, `passwordGuid` only (an option the `crypto.createSecretKey` page names but does not list), and a `secret` that does not exist (C-006; the cases with a real secret are in [crypto-api-secret](crypto-api-secret.md)).

## Results

Not run yet.

## Explanation

Not run yet. What each outcome would mean:

- `hash` or `hmac` rejecting MD5 and SHA-1 means `noWeakHash` reports those calls as code that cannot run. Returning a `SecureString` for them is not proof that they work: a `SecureString` may be computed only when it is sent, so read the `String()` length and the API-secret probe beside it.
- `https.HashAlg` members tell the typings gap in C-032 which members to add.
- A `SecureString` key accepted by `hmac` settles C-040 for Oracle's page.

## Decision

None until the probe runs.
