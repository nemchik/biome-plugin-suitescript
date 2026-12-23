// A default import beside named or namespace ones holds the module too.
import record, { Type } from "N/record";
import search, * as all from "N/search";

export const onRequest = () => {
  record.lod({ type: Type.CUSTOMER, id: 1 }); // reported
  search.serch({ type: "customer" }); // reported
  all.serch({ type: "customer" }); // reported
  return record.load({ type: Type.CUSTOMER, id: 1 });
};
