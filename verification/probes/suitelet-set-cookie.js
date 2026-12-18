/**
 * #39: may a Suitelet set `Set-Cookie`? noInsecureCookie assumes it can (the
 * OWASP skill says Suitelet cookies "must include security attributes"). The
 * probe writes its own response; a call the real response refuses comes back
 * as `THROWS`. It shows acceptance only: whether a browser receives the
 * cookies is a maintainer step, since requestSuitelet keeps only the first
 * value of each header. Cookie names start with `sv_` so they are reported
 * whole.
 *
 * @NApiVersion 2.1
 * @scriptType Suitelet
 * @rule noInsecureCookie
 */
define([], () => ({
  run(_params, { response }) {
    response.setHeader({
      name: "Set-Cookie",
      value: "sv_set=1; Path=/; Secure; HttpOnly; SameSite=Lax",
    });
    response.addHeader({
      name: "Set-Cookie",
      value: "sv_add=2; Path=/; Secure; HttpOnly; SameSite=Strict",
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
