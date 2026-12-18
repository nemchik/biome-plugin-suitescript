import { owasp, type RuleData, safe } from "../sources.ts";

export default {
  cases: [
    ["noInsecureRandom.js", 4],
    ["noInsecureRandom-timestamp.js", 9],
  ],
  description:
    "No `Math.random()` for a token, id or secret (turned into a string, or stored under such a name), and no timestamp (`Date.now()`) made into or stored as a token, nonce or secret; use `N/crypto/random`",
  preset: {
    optIn:
      "it guesses intent from names and string use, and `Math.random()` has legitimate uses (the SAFE guide samples with it)",
  },
  sources: [
    owasp(),
    owasp(
      "OWASP skill: cryptography",
      "references/06-cryptography-data-protection.md",
    ),
    safe("SAFE guide: security", "references/05-security-privacy.md"),
  ],
} satisfies RuleData;
