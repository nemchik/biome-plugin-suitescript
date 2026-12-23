// A default import beside named or namespace ones, and a module taken from "N".
import { record } from "N";
import q from "N/query";
import rec, { Type } from "N/record";
import s, * as search from "N/search";

export const read = (ids: number[]) => {
  for (const id of ids) {
    q.runSuiteQL({ query: "SELECT 1" }); // reported
    rec.load({ type: Type.CUSTOMER, id }); // reported
    s.lookupFields({ type: "customer", id, columns: ["email"] }); // reported
    search.lookupFields({ type: "customer", id, columns: ["email"] }); // reported
    record.load({ type: "customer", id }); // reported
  }
};
