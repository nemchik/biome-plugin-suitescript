import { owasp, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["r-server.js", 1],
    ["noWeakHash.js", 10],
  ],
  description:
    "No MD5 or SHA-1 in `crypto.createHash` or `createHmac`, and no SHA-1 in `certificate.createSigner`: each throws",
  details:
    "The error is `HASHING_ALGORITHM_IS_NO_LONGER_VALID`, which the signer throws at `sign()`. The algorithm is read from the enum member or a string.",
  preset: "recommended",
  sources: [owasp()],
  tierZero: [
    "0005-guessing-rules-are-in-no-preset",
    "0013-rule-severity-means-it-breaks-or-it-should-not-be-done",
  ],
  verifications: [
    "crypto-hashalg",
    "crypto-hmac-algorithms",
    "crypto-api-secret",
    "https-securestring-hash",
    "certificate-signing",
  ],
} satisfies RuleData;
