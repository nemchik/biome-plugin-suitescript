import { owasp, type RuleData, typings } from "../sources.ts";

export default {
  cases: [
    ["noStringCryptoKey.js", 3],
    ["noStringCryptoKey-built.js", 6],
  ],
  description:
    "No string `key` (a literal, `encode.convert()` or a `+` with a string) for `crypto.createCipher`, `createDecipher` or `createHmac`; use a `SecretKey`",
  preset: "recommended",
  sources: [
    owasp(),
    owasp(
      "OWASP skill: cryptography",
      "references/06-cryptography-data-protection.md",
    ),
    typings("crypto"),
  ],
  verifications: ["crypto-hmac-algorithms", "crypto-api-secret"],
} satisfies RuleData;
