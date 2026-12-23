/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(["N/https"], (https) => {
  const execute = () => {
    // Reported: a quoted key is the same key.
    https.post({
      "url": "http://example.com/orders",
      "headers": { "X_Api_Version": "1", "Accept": "*/*" },
      body: "",
    });
    https.get({ 'url': 'http://example.com/orders', 'headers': { X_Trace: "1" } });
    // Not reported.
    https.get({ "url": "https://example.com/orders", "headers": { "X-Trace": "1" } });
  };
  return { execute };
});
