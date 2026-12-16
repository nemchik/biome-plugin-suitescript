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
    t("Object.keys(https.HashAlg)", () => Object.keys(https.HashAlg).sort());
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
