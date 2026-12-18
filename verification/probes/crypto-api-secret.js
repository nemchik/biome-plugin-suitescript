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
    const redact = (text) => String(text).replace(/[0-9a-f]{16,}/gi, "<HEX>");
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
    t("crypto.createSecretKey with secret: .secret is the script id", () => {
      const key = crypto.createSecretKey({
        encoding: encode.Encoding.UTF_8,
        secret,
      });
      return key.secret === secret;
    });
    t(
      "crypto.createSecretKey with guid and secret",
      cryptoKey({ encoding: encode.Encoding.UTF_8, guid: sampleGuid, secret }),
    );
    t(
      "crypto.createSecretKey with passwordGuid only",
      cryptoKey({ encoding: encode.Encoding.UTF_8, passwordGuid: sampleGuid }),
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
        h.update({ input: "probe", inputEncoding: encode.Encoding.UTF_8 });
        at.step = "digest";
        const digest = h.digest({ outputEncoding: encode.Encoding.HEX });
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
      hmac(crypto.HashAlg.SHA256, () => https.createSecretKey({ secret })),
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
        c.update({ input: "probe", inputEncoding: encode.Encoding.UTF_8 });
        at.step = "cipher final";
        const payload = c.final({ outputEncoding: encode.Encoding.BASE_64 });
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
        const clear = d.final({ outputEncoding: encode.Encoding.UTF_8 });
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
