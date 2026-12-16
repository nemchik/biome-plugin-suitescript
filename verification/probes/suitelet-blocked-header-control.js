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
        // Engine fingerprints (#192 user story 41; unverified which one is reliable).
        engine: {
          "typeof Graal": typeof Graal,
          "typeof Object.prototype.toSource": typeof Object.prototype.toSource,
        },
      }),
    });
  },
}));
