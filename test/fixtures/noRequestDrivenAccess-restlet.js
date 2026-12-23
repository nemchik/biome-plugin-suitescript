/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(["N/record", "N/search"], (record, search) => {
  // Reported: the OWASP skill's IDOR example (OSCP-016).
  const get = (requestParams) => {
    const order = record.load({ type: "salesorder", id: requestParams.orderId });
    return { total: order.getValue({ fieldId: "total" }) };
  };
  // Reported: the id from a destructured body, and a lookup by request type and id.
  const post = ({ id, type }) => {
    search.lookupFields({ type, id, columns: ["entityid"] });
    return record.copy({ type: "customer", id });
  };
  // Reported: returned as an entry point, whatever its own name.
  const save = (options) => record.load({ type: options.type, id: options.id });
  // Not reported: not an entry point's argument.
  const helper = (options) => record.load({ type: options.type, id: options.id });
  return { get, post, put: save, helper };
});
