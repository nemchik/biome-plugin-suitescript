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
    const redact = (text) => String(text).replace(/[0-9a-f]{16,}/gi, "<HEX>");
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
      t(`certificate.HashAlg.${name}`, () => String(certificate.HashAlg[name]));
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
        h.update({ input: "probe", inputEncoding: encode.Encoding.UTF_8 });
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
        c.update({ input: "probe", inputEncoding: encode.Encoding.UTF_8 });
        at.step = "final";
        const payload = c.final({ outputEncoding: encode.Encoding.BASE_64 });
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
