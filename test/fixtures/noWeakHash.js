/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(["N/crypto", "N/https", "N/certificate"], (crypto, https, certificate) => {
  const WEAK = crypto.HashAlg.SHA1;

  const execute = () => {
    // Reported: verified to throw HASHING_ALGORITHM_IS_NO_LONGER_VALID.
    crypto.createHash({ algorithm: crypto.HashAlg.MD5 });
    crypto.createHash({ algorithm: "SHA1" });
    crypto.createHash({ algorithm: WEAK });
    crypto.createHmac({ algorithm: crypto.HashAlg.MD5, key: secretKey() });
    crypto.createHmac({ algorithm: crypto.HashAlg.SHA1, key: secretKey() });
    crypto.createHmac({ algorithm: "MD5", key: secretKey() });
    crypto.createHmac({ algorithm: "SHA1", key: secretKey() });

    // Left alone: strong algorithms.
    crypto.createHash({ algorithm: crypto.HashAlg.SHA256 });
    crypto.createHmac({ algorithm: crypto.HashAlg.SHA512, key: secretKey() });

    // Left alone: not verified to reject MD5 or SHA-1.
    https.createSecureString({ input: "x" }).hash({ algorithm: https.HashAlg.MD5 });
    certificate.createSigner({ certId: "custcertificate_x", algorithm: "SHA1" });
    const members = [crypto.HashAlg.MD5];

    // Left alone: a createHash that is not N/crypto's.
    const other = { createHash: () => undefined };
    other.createHash({ algorithm: "MD5" });
    return members;
  };

  const secretKey = () => crypto.createSecretKey({ guid: "x" });

  return { execute };
});
