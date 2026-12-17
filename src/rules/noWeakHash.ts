import { ast, defineRule, registerDiagnostic } from "@biomejs/runtime/plugin";
import { resolveConst } from "../lib/bindings.ts";
import { moduleOfReceiver } from "../lib/module-calls.ts";
import { optionsObject, propertyValue, stringValue } from "../lib/options.ts";

// Verified (2026.2, sandbox): `crypto.createHash` throws
// HASHING_ALGORITHM_IS_NO_LONGER_VALID for MD5 and SHA-1, by enum member or by string
// (docs/verification/results/crypto-hashalg.md, C-008), and `crypto.createHmac` throws
// the same at the call for MD5 and SHA-1, by `HashAlg` member or by the string 'MD5' or
// 'SHA1', with a real secret key (docs/verification/results/crypto-hmac-algorithms.md,
// crypto-api-secret.md). The code cannot run, so the rule is `error` in `recommended`
// under ADR 0013 and left the no-preset list of ADR 0005: it no longer guesses at intent.
// It reports exactly those calls. Left alone: `SecureString.hash` and `hmac` (they accept
// MD5 and SHA-1: docs/verification/results/https-securestring-hash.md), the PGP signing
// APIs (not verified), and `certificate.createSigner` (SHA-1 throws at `sign()`, not at
// the call: docs/verification/results/certificate-signing.md; not reported yet). Oracle's
// OWASP skill (Tier 1) says MD5 and SHA-1 "are broken and must never be used for
// security-sensitive operations".
const CALLS: Record<string, { member: boolean; string: boolean }> = {
  createHash: { member: true, string: true },
  createHmac: { member: true, string: true },
};
const NAMES: Record<string, string> = { MD5: "MD5", SHA1: "SHA-1" };

export const noWeakHash = defineRule({
  query: ast("JS_CALL_EXPRESSION", { semantic: true }),
  run(node, { model }) {
    const callee = node.callee;
    if (callee?.kind !== "JS_STATIC_MEMBER_EXPRESSION") return;
    const [receiver, member] = callee.children();
    if (!receiver || !member || !Object.hasOwn(CALLS, member.text)) return;
    const forms = CALLS[member.text];
    if (!forms) return;
    if (moduleOfReceiver(receiver, model) !== "N/crypto") return;
    const options = optionsObject(node);
    const algorithm = options && propertyValue(options, "algorithm");
    const value = resolveConst(algorithm, model);
    let weak: string | undefined;
    if (forms.member && value?.kind === "JS_STATIC_MEMBER_EXPRESSION") {
      weak = /(^|\.)HashAlg\.(MD5|SHA1)$/.exec(value.text)?.[2];
    } else if (forms.string) {
      weak = stringValue(value);
    }
    if (!algorithm || !weak || !Object.hasOwn(NAMES, weak)) return;
    registerDiagnostic(
      algorithm,
      "error",
      `crypto.${member.text}() rejects ${NAMES[weak]} at runtime (HASHING_ALGORITHM_IS_NO_LONGER_VALID); use SHA256 or SHA512.`,
    );
  },
});
