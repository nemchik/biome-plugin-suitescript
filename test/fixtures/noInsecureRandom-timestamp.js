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
    const nonce = "n" + new Date().getTime();
    const session = { csrfToken: `csrf-${Date.now()}`, sessionId: "s" + Date.now() };
    // Reported: token names, matched by word, not by substring.
    const pageToken = "p" + Date.now();
    const messageToken = `m-${Date.now()}`;
    const sendToken = "s" + Date.now();
    // Reported: a bare clock reading under a token name with no time word.
    const rawNonce = new Date().getTime();
    const salt = Date.now();

    // Not reported: a bare clock reading under a name with a time word is a time.
    session.lastTokenRefresh = Date.now();
    const otpSentOn = Date.now();
    const tokenIssuedAt = new Date().getTime();
    const nonceDate = Date.now();
    // Not reported: "otp", "guid" and "age" inside other words.
    const rootPath = "exports_" + Date.now();
    const screenshotPath = "shot_" + Date.now() + ".png";
    const notPaidRef = "np-" + Date.now();
    const guideVersion = "v" + Date.now();
    // Not reported: a template that joins the clock to a signature (references/09's GOOD CSRF token).
    const signature = random.generateUUID();
    const csrfPair = `${Date.now()}.${signature}`;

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
    return [generateTokenTimestamp(), nonce, session, pageToken, messageToken, sendToken, rawNonce, salt, otpSentOn, tokenIssuedAt, nonceDate, rootPath, screenshotPath, notPaidRef, guideVersion, csrfPair, ref, startTime, tokenExpiry, sessionStart, cacheKey, token, otp];
  };
  return { onRequest };
});
