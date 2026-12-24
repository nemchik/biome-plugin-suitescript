import { owasp, type RuleData } from "../sources.ts";

export default {
  cases: [
    ["noSensitiveLog.js", 7],
    ["noSensitiveLog-tested.js", 9],
    ["request-this-parameter.ts", 1],
    ["matrix-this-parameter.ts", 1],
    // An entry point returned, exported or set on `exports` under another name.
    ["matrix-renamed-suitelet.js", 1],
    ["matrix-split-calls.js", 1],
    // Read by destructuring, a quoted key or a copy.
    ["parameter-read-suitelet.js", 6],
    // A function with an entry point's name that the module does not return.
    ["entry-point-other-name-own-name.js", 1],
    ["entry-point-own-name-dispatch.js", 2],
    ["class-members-parameters.js", 1],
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
