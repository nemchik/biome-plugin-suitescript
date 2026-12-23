import * as rec from "N/record";
import * as s from "N/search";

export const emails = (ids: number[]) =>
  ids.map((id) => s.lookupFields({ type: "customer", id, columns: ["email"] })); // reported

export class Loader {
  load(ids: readonly number[]) {
    for (const id of ids as number[]) {
      rec.load({ type: rec.Type.CUSTOMER, id }); // reported
    }
  }
}
