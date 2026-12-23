/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/record", "N/search", "N/format", "N/https"], (record, search, format, https) => {
  // Refused at script record creation in 2.1 (unrunnable-entry-scripts, fifth round).
  const TYPES = { so: record.Type.SALES_ORDER };
  // These enums worked.
  const OTHER = {
    group: search.Summary.GROUP,
    asc: search.Sort.ASC,
    tz: format.Timezone.AMERICA_CHICAGO,
    post: https.Method.POST,
  };
  const onRequest = (context) => {
    context.response.write(JSON.stringify({ TYPES, OTHER, po: record.Type.PURCHASE_ORDER }));
  };
  return { onRequest };
});
