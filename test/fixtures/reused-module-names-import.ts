// The same for the name of an import.
import * as log from "N/log";
import * as record from "N/record";

export const read = (store: any, ids: number[]) => {
  record.load("a", "b"); // reported by noPositionalOptions
  log.debug("only a title"); // reported by preferLogDetails
  for (const id of ids) record.load({ id, type: "customer" }); // reported by noLookupInLoop
  {
    const { log, record } = store;
    record.load("a", "b");
    log.debug("only a title");
    for (const id of ids) record.load({ id, type: "customer" });
  }
};
