/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
const main = (https, own) => {
  const onRequest = (context) => {
    https.get({ url: "http://a.example" });
    own.get({ url: "http://a.example" }); // not reported
    let client = https;
    if (context.request.parameters.own) client = own;
    client.get({ url: "http://a.example" }); // not reported: it may be the project's own
  };
  return { onRequest };
};
define(["N/https", "./own"], main);
