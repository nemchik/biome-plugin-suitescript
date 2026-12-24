/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/https", "N/log"], (https, log) => {
  const onRequest = (context) => {
    const headers = context.request.headers;
    const response = https.get({ url: "https://api.example.com" });

    // Left alone: the value is only tested, so what is logged holds none of it.
    log.debug("Condition", headers ? "yes" : "no");
    log.debug("In parentheses", (headers) ? "yes" : "no");
    log.debug("Not", { has: !!headers });
    log.debug("Typeof", typeof headers);
    log.debug("Void", void headers);
    log.debug("And", headers && "yes");
    log.debug("In", "authorization" in headers);
    log.debug("Instanceof", headers instanceof Object);
    log.debug("Response", response ? "yes" : "no");
    log.debug("Response code", response && response.code);
    log.debug("Response headers", response.headers ? "yes" : "no");

    // Reported: the value itself can be logged.
    log.debug("Or", headers || {});
    log.debug("Nullish", headers ?? "none");
    log.debug("Chosen", context.id ? headers : null);
    log.debug("Otherwise", context.id ? null : headers);
    log.debug("Guarded", context.id && headers);
    log.debug("Fallback", context.id || headers);
    log.debug("Tested and logged", headers && JSON.stringify(headers));
    log.debug("Nested", { all: context.id ? (headers || {}) : null });
    log.debug("Response", response || "none");
  };
  return { onRequest };
});
