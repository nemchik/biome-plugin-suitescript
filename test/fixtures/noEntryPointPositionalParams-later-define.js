/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
  const onRequest = (context) => context.response.write("ok");
  return { onRequest };
});
// Not reported: NetSuite uses the first `define`, so nothing calls this function.
define([], () => {
  const onRequest = (request, response) => response.write(request.method);
  return { onRequest };
});
