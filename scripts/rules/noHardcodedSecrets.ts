import { help, owasp, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["noHardcodedSecrets-script-id.js", 4],
    ["noHardcodedSecrets-names.js", 4],
  ],
  description:
    "No string literal assigned to `password`, `secret`, `apiKey`, ... (the script ID of an API Secret, `custsecret_...`, is fine)",
  example: "secrets.js",
  preset: {
    optIn: "it guesses from names, so it can misfire on look-alike names",
  },
  sources: [owasp(), help("security considerations", "chapter_159804448843")],
  tierZero: ["0005-guessing-rules-are-in-no-preset"],
} satisfies RuleData;
