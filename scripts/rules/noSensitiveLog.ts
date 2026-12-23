import { owasp, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["noSensitiveLog.js", 7],
    ["request-this-parameter.ts", 1],
  ],
  description:
    "No entry point request headers, whole `https` response or whole response headers in a `log.*` call",
  preset: "recommended",
  sources: [
    owasp(),
    owasp("OWASP skill: logging", "references/10-logging-monitoring.md"),
    owasp(
      "OWASP skill: misconfiguration",
      "references/05-security-misconfiguration.md",
    ),
  ],
} satisfies RuleData;
