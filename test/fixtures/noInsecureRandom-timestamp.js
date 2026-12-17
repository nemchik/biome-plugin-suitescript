/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/crypto/random"], (random) => {
  // Reported: references/06's BAD "Timestamp-based tokens".
  function generateTokenTimestamp() {
    return "token_" + Date.now().toString(36);
  }
  const onRequest = (context) => {
    // Reported: a nonce, a CSRF token and a session id made from the clock.
    const nonce = new Date().getTime();
    const session = { csrfToken: `csrf-${Date.now()}`, sessionId: "s" + Date.now() };

    // Not reported: error references, timings and expiries (the skill's GOOD samples).
    const ref = "ERR-" + Date.now().toString(36).toUpperCase();
    const startTime = Date.now();
    const tokenExpiry = Date.now() + 3600 * 1000;
    const sessionStart = new Date().getTime();
    const cacheKey = "report-" + Date.now();
    // Not reported: a timestamp that only travels with an HMAC (references/09's GOOD CSRF token).
    const timestamp = Date.now().toString();
    const token = timestamp + "." + random.generateUUID();
    // Not reported: the secure replacement.
    const otp = random.generateInt({ min: 100000, max: 999999 });
    return [generateTokenTimestamp(), nonce, session, ref, startTime, tokenExpiry, sessionStart, cacheKey, token, otp];
  };
  return { onRequest };
});
