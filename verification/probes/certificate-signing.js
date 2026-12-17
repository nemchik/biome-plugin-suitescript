/**
 * Does `N/crypto/certificate` sign and verify with SHA-1 (#230)? The type
 * definitions comment out `HashAlg.SHA1` and Oracle lists SHA256, SHA384 and
 * SHA512, yet crypto-hmac-algorithms found `certificate.HashAlg.SHA1` at
 * runtime and `createSigner` reaching the certificate lookup with 'SHA1'
 * (refused there for a missing permission). This signs and verifies with a
 * real certificate, with the algorithm as a string and as a `HashAlg` member,
 * SHA-1 against SHA-256 as the control, and reports each step's success or
 * error. A missing certificate is the control for the lookup.
 *
 * Needs a throwaway certificate with the script id
 * `custcertificate_bps_probe`, which the maintainer uploads by hand (Setup >
 * Company > Certificates; an agent never does). Without it every real-
 * certificate case reports the missing-certificate error. Nothing derived from
 * the key is returned: only the signature's type and length, and whether
 * verify accepted it.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @permission LIST_CERTIFICATES VIEW
 * @rule noWeakHash
 */
define(["N/crypto/certificate"], (certificate) => ({
  run() {
    const result = {};
    const certId = "custcertificate_bps_probe";
    // Error messages may echo key material; never let it into the output.
    const redact = (text) => String(text).replace(/[0-9a-f]{16,}/gi, "<HEX>");
    const fail = (at, e) =>
      `THROWS at ${at}: ${e?.name}: ${redact(e?.message)}`;
    result.engine = {
      graal: typeof Graal,
      guess:
        typeof Object.prototype.toSource === "function"
          ? "2.0"
          : typeof Promise === "function"
            ? "2.1"
            : "unknown",
      promise: typeof Promise,
      toSource: typeof Object.prototype.toSource,
    };

    const signAndVerify = (label, algorithm, cert = certId) => {
      const signKey = `sign with ${label}`;
      const verifyKey = `verify with ${label}`;
      let at = "createSigner";
      let signature;
      try {
        const signer = certificate.createSigner({ algorithm, certId: cert });
        at = "update";
        signer.update({ input: "x" });
        at = "sign";
        signature = signer.sign();
        result[signKey] =
          `signature ${typeof signature}, length ${String(signature).length}`;
      } catch (e) {
        result[signKey] = fail(at, e);
        return;
      }
      at = "createVerifier";
      try {
        const verifier = certificate.createVerifier({
          algorithm,
          certId: cert,
        });
        at = "update";
        verifier.update({ input: "x" });
        at = "verify";
        const verified = verifier.verify({ signature });
        result[verifyKey] =
          `verify returned ${typeof verified === "boolean" ? verified : typeof verified}`;
      } catch (e) {
        result[verifyKey] = fail(at, e);
      }
    };

    for (const name of ["SHA1", "SHA256"]) {
      signAndVerify(`the string '${name}'`, name);
      signAndVerify(`HashAlg.${name}`, certificate.HashAlg[name]);
    }
    signAndVerify(
      "the string 'SHA256' and a missing certificate",
      "SHA256",
      "custcertificate_bps_probe_missing",
    );
    return result;
  },
}));
