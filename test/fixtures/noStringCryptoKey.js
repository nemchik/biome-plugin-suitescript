/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(["N/crypto", "N/encode", "N/runtime"], (crypto, encode, runtime) => {
  const HMAC_KEY = "shared-secret";

  const execute = () => {
    // Reported: a string literal, a template literal and a const bound to a string.
    crypto.createCipher({
      algorithm: crypto.EncryptionAlg.AES,
      key: "SuperSecretKey2024!",
    });
    crypto.createHmac({ algorithm: crypto.HashAlg.SHA256, key: `k-${1}` });
    crypto.createDecipher({
      algorithm: crypto.EncryptionAlg.AES,
      iv: "abc",
      key: HMAC_KEY,
    });

    // Left alone: a SecretKey from createSecretKey, and a value read at runtime.
    const keyGuid = runtime
      .getCurrentScript()
      .getParameter({ name: "custscript_enc_key_guid" });
    const secretKey = crypto.createSecretKey({
      encoding: encode.Encoding.UTF_8,
      guid: keyGuid,
    });
    crypto.createCipher({ algorithm: crypto.EncryptionAlg.AES, key: secretKey });
    crypto.createHmac({
      algorithm: crypto.HashAlg.SHA256,
      key: crypto.createSecretKey({ guid: keyGuid }),
    });
    const key = secretKey;
    crypto.createHmac({ algorithm: crypto.HashAlg.SHA256, key });
  };

  // Left alone: a createCipher that is not N/crypto's.
  const other = { createCipher: () => undefined };
  other.createCipher({ key: "not N/crypto" });

  return { execute };
});
