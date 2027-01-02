import { ast, registerDiagnostic } from "@biomejs/runtime/plugin";
import { resolveConst } from "../lib/bindings.ts";
import { defineRule } from "../lib/file.ts";
import { moduleOfReceiver } from "../lib/module-calls.ts";
import { optionsObject, propertyValue, stringValue } from "../lib/options.ts";

// Verified (2026.2, sandbox): `crypto.createHash` throws
// HASHING_ALGORITHM_IS_NO_LONGER_VALID for MD5 and SHA-1, by enum member or by string
// (docs/verification/results/crypto-hashalg.md, C-008), and `crypto.createHmac` throws
// the same at the call for MD5 and SHA-1, by `HashAlg` member or by the string 'MD5' or
// 'SHA1', with a real secret key (docs/verification/results/crypto-hmac-algorithms.md,
// crypto-api-secret.md). `certificate.createSigner` accepts SHA-1 (the string 'SHA1' or
// `HashAlg.SHA1`) but the signer's `sign()` throws the same error with a real
// certificate (docs/verification/results/certificate-signing.md); every signer exists to
// sign, so the maintainer chose to report the call (2026-12-16). Its string is matched in
// any case; MD5 and `createVerifier` were not tried there and are left alone. The code
// cannot run, so the rule is `error` in `recommended` under ADR 0013 and left the
// no-preset list of ADR 0005: it no longer guesses at intent. Also left alone:
// `SecureString.hash` and `hmac` (they accept MD5 and SHA-1:
// docs/verification/results/https-securestring-hash.md) and the PGP signing APIs (not
// verified). Oracle's OWASP skill (Tier 1) says MD5 and SHA-1 "are broken and must
// never be used for security-sensitive operations".
type HashCall = {
  module: string;
  /** The weak algorithms reported, by `HashAlg` member name. */
  weak: readonly string[];
  /** Whether a string value is matched without regard to case. */
  anyCase: boolean;
  message: (name: string) => string;
};
const NAMES: Record<string, string> = { MD5: "MD5", SHA1: "SHA-1" };
const cryptoCall = (member: string): HashCall => ({
  anyCase: false,
  message: (name) =>
    `crypto.${member}() rejects ${name} at runtime (HASHING_ALGORITHM_IS_NO_LONGER_VALID); use SHA256 or SHA512.`,
  module: "N/crypto",
  weak: ["MD5", "SHA1"],
});
const CALLS: Record<string, HashCall> = {
  createHash: cryptoCall("createHash"),
  createHmac: cryptoCall("createHmac"),
  createSigner: {
    anyCase: true,
    message: (name) =>
      `certificate.createSigner() accepts ${name}, but sign() rejects it at runtime (HASHING_ALGORITHM_IS_NO_LONGER_VALID); use SHA256 or SHA512.`,
    module: "N/crypto/certificate",
    weak: ["SHA1"],
  },
};

export const noWeakHash = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const callee = node.callee;
    if (callee?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return;
    const [receiver, member] = callee.children();
    if (!receiver || !member || !Object.hasOwn(CALLS, member.text)) return;
    const call = CALLS[member.text];
    if (!call) return;
    if (moduleOfReceiver(receiver, model) !== call.module) return;
    const options = optionsObject(node);
    const algorithm = options && propertyValue(options, "algorithm");
    const value = resolveConst(algorithm, model);
    let weak: string | undefined;
    if (value?.kind === "JS_STATIC_MEMBER_EXPRESSION") {
      weak = /(^|\.)HashAlg\.(\w+)$/.exec(value.text)?.[2];
    } else {
      weak = stringValue(value);
      if (call.anyCase) weak = weak?.toUpperCase();
    }
    if (!algorithm || !weak || !call.weak.includes(weak)) return;
    registerDiagnostic(algorithm, "error", call.message(NAMES[weak] ?? weak));
  },
});
