/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(["N/crypto", "N/encode", "N/runtime"], (crypto, encode, runtime) => {
  // references/06's BAD "Base64-encoded secrets (obscured, not secured)".
  const SECRET = encode.convert({
    string: "bXlfc2VjcmV0X2tleQ==",
    inputEncoding: encode.Encoding.BASE_64,
    outputEncoding: encode.Encoding.UTF_8,
  });

  const execute = () => {
    const suffix = runtime.getCurrentScript().getParameter({ name: "custscript_suffix" });
    // Reported: a key decoded with encode.convert, directly or through a const.
    crypto.createHmac({ algorithm: crypto.HashAlg.SHA256, key: SECRET });
    crypto.createCipher({
      algorithm: crypto.EncryptionAlg.AES,
      key: encode.convert({
        string: suffix,
        inputEncoding: encode.Encoding.HEX,
        outputEncoding: encode.Encoding.UTF_8,
      }),
    });
    // Reported: a key built by string concatenation.
    crypto.createHmac({ algorithm: crypto.HashAlg.SHA256, key: "prefix-" + suffix });
    const joined = `${suffix}-key`;
    crypto.createDecipher({ algorithm: crypto.EncryptionAlg.AES, iv: "abc", key: joined });
    // Reported: a template with a value in it, and a string method on a built key.
    crypto.createHmac({ algorithm: crypto.HashAlg.SHA256, key: `k-${suffix}` });
    crypto.createHmac({
      algorithm: crypto.HashAlg.SHA256,
      key: encode
        .convert({
          string: suffix,
          inputEncoding: encode.Encoding.HEX,
          outputEncoding: encode.Encoding.UTF_8,
        })
        .toUpperCase(),
    });

    // Left alone: a SecretKey from createSecretKey, even with a GUID built by +.
    const key = crypto.createSecretKey({
      guid: "custsecret_" + suffix,
      encoding: encode.Encoding.UTF_8,
    });
    crypto.createHmac({ algorithm: crypto.HashAlg.SHA256, key });
    crypto.createHmac({ algorithm: crypto.HashAlg.SHA256, key: key });
  };

  return { execute };
});
