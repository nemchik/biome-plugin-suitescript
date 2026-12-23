/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => ({
  // Reported, on one line: the second parameter is split over several.
  onRequest(
    { request },
    {
      response,
      status = 200,
    },
  ) {
    response.write(`${request.method} ${status}`);
  },
}));
