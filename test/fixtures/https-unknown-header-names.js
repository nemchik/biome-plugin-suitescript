/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(["N/https"], (https) => {
  const execute = () => {
    const MY_HEADERS = { "X-Trace": "1" };
    const MY_HEADER = "X-Trace";
    const connection = { "X-Trace": "1" };
    const authorization = { "X-Trace": "1" };
    const url = "https://example.com/orders";
    // Not reported: the name of a variable is not the name of a header.
    https.get({ url, headers: { ...MY_HEADERS } });
    https.get({ url, headers: { [MY_HEADER]: "1" } });
    https.get({ url, headers: { ...connection } });
    https.requestRestlet({ scriptId: "a", deploymentId: "b", headers: { ...authorization } });
    // Reported: the header beside a spread, and a computed key that is a string.
    https.get({ url, headers: { ...MY_HEADERS, ["X_Trace"]: "1" } });
    https.get({ url, headers: { ...connection, Via: "1.0 x" } });
    https.requestRestlet({ scriptId: "a", deploymentId: "b", headers: { ...authorization, Authorization: "x" } });
  };
  return { execute };
});
