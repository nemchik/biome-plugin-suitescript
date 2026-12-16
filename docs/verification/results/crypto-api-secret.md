# Crypto with an API secret: `createHmac`, `SecureString.hmac`, `createSecretKey` options and string keys

**Not run yet.** The probe is written for the 1.0 batch (#226) and runs after the maintainer creates the API secret below and deploys (#228). `run --draft` never writes over an existing page, so after the run, fill in the Test, Results, Explanation and Decision sections by hand from the probe and its output, and set the date.

- **NetSuite version:** 2026.2 (the sandbox's version when the probe was written; confirm at the run)
- **Account type:** sandbox
- **Date:** not run yet
- **Method:** deployed RESTlet (the verification runner; a writing probe, so it runs in the RESTlet host)
- **Script type:** RESTlet
- **Probe:** [verification/probes/crypto-api-secret.js](../../../verification/probes/crypto-api-secret.js)
- **Contradictions settled:** none yet (tests C-006 and C-033)
- **Issue:** [#226](https://github.com/nemchik/biome-plugin-suitescript/issues/226), [#71](https://github.com/nemchik/biome-plugin-suitescript/issues/71) part 2

## Setup: the API secret

The maintainer creates it by hand in the sandbox, at Setup > Company > Preferences > API Secrets > Create New. An agent never creates it.

- **ID:** the saved script id must read `custsecret_bps_crypto_probe` (NetSuite adds the `custsecret` prefix; check the list after saving).
- **Password:** 32 characters, each `0-9` or `a-f`, generated at random for this test and kept nowhere else. 32 characters is a valid AES key length, and hex text decodes under both the `HEX` and the `UTF_8` encoding. It is a throwaway value that guards nothing.
- **Restrictions:** clear Allow For All Scripts and set Restrict To Scripts to `customscript_suitescript_verify_rh` (the RESTlet host, where a writing RESTlet probe runs). Leave Restrict To Employees empty. Clear Allow For All Domains and enter an invalid domain in Restrict To Domains, as Oracle suggests for a secret never sent anywhere. Leave Available to SuiteApp cleared.

A change to the secret takes effect without a deploy, so if the probe reports an access error, widen the restriction (add `customscript_suitescript_verify_sl`, the slot that forwards to the host) and run it again, and record what was needed here.

## Test

The probe, [verification/probes/crypto-api-secret.js](../../../verification/probes/crypto-api-secret.js). It never returns anything derived from the secret: only types, lengths, property names and whether a round trip matched. Error messages pass through a filter that replaces any run of 16 or more hex characters. It reports:

- `engine`: the script's `apiVersion`, `typeof Graal` and `typeof globalThis`;
- `crypto.createSecretKey` with `secret`, with `guid` and `secret` together, with `passwordGuid` only and with `secret` and `passwordGuid` (the `crypto.createSecretKey` page names `passwordGuid` without listing it), and whether `SecretKey.secret` is the script id;
- `crypto.createHmac` with MD5, SHA-1, SHA-256 and SHA-512 and the real key, with a secret that does not exist, and with a key from `https.createSecretKey`;
- an AES encrypt and decrypt round trip with the real key (the control) and with a 32-character string key (`noStringCryptoKey`);
- `https.createSecretKey` with `secret`, with `secret` and `encoding`, and with `guid` and `secret` (C-006, #71 part 2: what `noSecretKeyGuidAndSecret` reports);
- `SecureString.hmac` with MD5, SHA-1 and SHA-256, each with a key from `https.createSecretKey`, from `crypto.createSecretKey` and a `SecureString` of `{custsecret_bps_crypto_probe}` (C-033);
- `SecureString.hash` of a `SecureString` of the secret, and of one that does not exist.

## Results

Not run yet.

## Explanation

Not run yet. What each outcome would mean:

- `createHmac` or `SecureString.hmac` rejecting MD5 and SHA-1 with a real key means `noWeakHash` reports them as code that cannot run; accepting them means they are a weak practice only, and the rule's message must not claim a failure for that API.
- The round trip matching with the secret and the string key failing settles `noStringCryptoKey`'s claim as a failure, not only a practice.
- `https.createSecretKey` with `guid` and `secret` throwing settles C-006 for `noSecretKeyGuidAndSecret` (`error`, `recommended`); accepting both means the rule becomes `warn` in `all`, as spec #192 decides.

## Decision

None until the probe runs.
