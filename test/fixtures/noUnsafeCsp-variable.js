/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define([], () => {
  const POLICY = ("script-src *");
  // Not reported: a parameter's default is not what a caller passes.
  const send = (response, csp = "script-src *") => {
    response.setHeader({ name: "Content-Security-Policy", value: csp });
  };
  const sendTo = ({ response, csp = "script-src *" }) => {
    response.setHeader({ name: "Content-Security-Policy", value: csp });
  };
  const onRequest = (context) => {
    // Reported: the variable, with or without parentheses.
    context.response.setHeader({ name: "Content-Security-Policy", value: POLICY });
    context.response.setHeader({ name: "Content-Security-Policy", value: (POLICY) });
    // Not reported: the default of a destructured property.
    const { csp = "script-src *" } = context.request.parameters;
    context.response.setHeader({ name: "Content-Security-Policy", value: csp });
    send(context.response, "script-src 'self'");
    sendTo({ response: context.response, csp: "script-src 'self'" });
  };
  return { onRequest };
});
