/**
 * @NApiVersion 2.1
 * @NScriptType Suitlet
 */
// An invalid @NScriptType value (noUnsupportedScriptType reports it): the type is
// inferred from the entry points, so this is still a Suitelet.
define(["N/record"], (record) => {
  const onRequest = (context) => {
    // Reported: the id straight from the request.
    record.load({ type: "salesorder", id: context.request.parameters.id });
  };
  return { onRequest };
});
