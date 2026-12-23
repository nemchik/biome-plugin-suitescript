/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
function factory(log) {
  // Reported: the factory is given to `define` by its name.
  function onRequest(request, response) {
    response.write(request.method);
  }
  // Not reported: a function inside another function is not the entry point.
  function build() {
    function onRequest(a, b) {
      return a + b;
    }
    return onRequest(1, 2);
  }
  log.debug({ title: "built", details: build() });
  return { onRequest };
}
define(["N/log"], factory);
