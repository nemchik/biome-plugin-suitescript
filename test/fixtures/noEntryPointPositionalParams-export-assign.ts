/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// Reported: `export =` gives the object to NetSuite, not to the script.
export = {
  onRequest(request: unknown, response: unknown) {
    return response;
  },
};
