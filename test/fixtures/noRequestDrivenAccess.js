/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/record", "N/search", "N/file", "N/error"], (
  record,
  search,
  file,
  error,
) => {
  const ALLOWED_TYPES = ["customrecord_feedback"];

  const onRequest = (context) => {
    const params = context.request.parameters;
    // Reported: the type and the id, straight from the request.
    record.load({ type: params.type, id: context.request.parameters.id });
    // Reported: a saved search id from the request, through a variable.
    const searchId = context.request.parameters["searchid"];
    search.load({ id: searchId });
    // Reported: a file path from the request (OSCP-029).
    const { path } = context.request.parameters;
    file.load({ id: path });
    // Reported: a record deleted by an id from the request.
    record.delete({ type: "customrecord_feedback", id: params.deleteId });

    // Reported: a numeric cast still lets the caller pick the record.
    record.load({ type: "salesorder", id: Number(params.id) });

    // Reported: a path built from the request (OSCP-029's BAD sample).
    const fileName = context.request.parameters.file;
    const filePath = "/SuiteScripts/uploads/" + fileName;
    file.load({ id: filePath });
    // Reported: a template built from the request, inline.
    file.load({ id: `/SuiteScripts/uploads/${params.other}` });
    // Not reported: the name is sanitised by a call first (OSCP-029's GOOD sample).
    const safeName = String(params.safe).split("/").pop();
    file.load({ id: "/SuiteScripts/uploads/" + safeName });

    // Not reported: the id is converted and checked first (OSCP-016's fix).
    const orderId = Number.parseInt(params.orderId, 10);
    if (!orderId) throw error.create({ name: "INVALID", message: "Bad id" });
    record.load({ type: "salesorder", id: orderId });
    // Not reported: a variable checked before use.
    const type = params.recordType;
    if (!ALLOWED_TYPES.includes(type)) return;
    record.submitFields({ type, id: 1, values: { memo: params.memo } });
    // Not reported: values, not the type or id.
    record.submitFields({
      type: "customer",
      id: 7,
      values: { comments: params.comments },
    });
  };
  return { onRequest };
});
