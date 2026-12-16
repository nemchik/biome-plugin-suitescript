/**
 * Control for suitelet-hsts-header: `Server` is on Oracle's Suitelet response
 * header blocklist, and the source of no contradiction. If setting it comes
 * back as `THROWS: SSS_INVALID_HEADER`, the host's replay surfaces a refusal,
 * so an HSTS result without `THROWS` means NetSuite accepted the call.
 *
 * @NApiVersion 2.1
 * @scriptType Suitelet
 * @rule noBlockedResponseHeader
 */
define([], () => ({
  run(_params, { response }) {
    response.setHeader({ name: "Server", value: "probe" });
    response.write({
      output: JSON.stringify({
        // Engine report: docs/verification/automation.md, "Engine report".
        engine: {
          graal: typeof Graal,
          guess:
            typeof Object.prototype.toSource === "function"
              ? "2.0"
              : typeof Promise === "function"
                ? "2.1"
                : "unknown",
          promise: typeof Promise,
          toSource: typeof Object.prototype.toSource,
        },
      }),
    });
  },
}));
