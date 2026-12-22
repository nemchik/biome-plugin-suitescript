import { owasp, type RuleData, safe, upgrade } from "../sources.ts";

export default {
  cases: [["noHardcodedAccountUrls.js", 6]],
  description:
    "No hard-coded account URL (an account domain, `scriptlet.nl`, `restlet.nl`, `media.nl` or a record page): build it with `N/url`",
  preset: "recommended",
  sources: [
    safe("SAFE guide, pitfall 102"),
    owasp(
      "OWASP skill, environment-specific values",
      "references/05-security-misconfiguration.md",
    ),
    upgrade(
      "upgrade skill, `nlapiResolveURL`",
      "references/breaking-changes.md",
    ),
  ],
} satisfies RuleData;
