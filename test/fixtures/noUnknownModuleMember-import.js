// Named imports: a misspelled one is undefined.
import record, { lod } from "N/record";
import { create as make, serch, lookupFields } from "N/search";
import { default as file, "laod" as load } from "N/file";
import * as runtime from "N/runtime";
import email from "N/email";
import { anything } from "N/unknown";
import { helper } from "./helper";

export const onRequest = () => {
  make({ type: record.Type.CUSTOMER });
  lookupFields({ columns: [], id: 1, type: "customer" });
  return [lod, serch, load, file, runtime, email, anything, helper];
};
