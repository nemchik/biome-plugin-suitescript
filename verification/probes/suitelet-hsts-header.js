/**
 * C-018: may a Suitelet set `Strict-Transport-Security`? The OWASP skill sets
 * it as a security header; Oracle's Suitelet response header blocklist names
 * it, and says setting one throws `SSS_INVALID_HEADER`. The probe writes its
 * own response, so a refused call comes back as `THROWS`. suitelet-blocked-
 * header-control sets `Server`, from the same list, to show what a refusal
 * looks like.
 *
 * @NApiVersion 2.1
 * @scriptType Suitelet
 * @contradiction C-018
 * @rule noBlockedResponseHeader
 */
define([], () => ({
  run(_params, { response }) {
    response.setHeader({
      name: "Strict-Transport-Security",
      value: "max-age=300",
    });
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
