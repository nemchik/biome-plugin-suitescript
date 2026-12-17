/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/https", "N/log"], (https, log) => {
  const onRequest = (context) => {
    // Reported: the request headers and whole https responses.
    log.debug("Request headers", JSON.stringify(context.request.headers));
    log.audit({ details: context.request.headers, title: "Headers" });
    const response = https.post({ body: "{}", url: "https://api.example.com" });
    log.debug("API response", JSON.stringify(response));
    log.debug("Inline", https.get({ url: "https://api.example.com" }));
    const { request } = context;
    log.debug("Destructured", request.headers);
    const req = context.request;
    log.debug("Alias", req.headers);
    // Reported: an https response's headers, whole (OWASP skill references/05).
    log.debug("Response headers", JSON.stringify(response.headers));

    // Left alone: one header, the header names, the status code, the body and
    // string conversion.
    log.debug("Agent", context.request.headers["user-agent"]);
    log.debug("Names", Object.keys(context.request.headers));
    log.audit("Status", { statusCode: response.code });
    log.error("Body", response.body);
    log.error("Response", `got ${response}`);
    log.debug("Concatenated", "headers: " + context.request.headers);
    log.debug("Parameters", JSON.stringify(context.request.parameters));
  };

  // Left alone: headers that are not an entry point's request.
  const helper = (request) => {
    log.debug("Helper", JSON.stringify(request.headers));
  };

  return { helper, onRequest };
});
