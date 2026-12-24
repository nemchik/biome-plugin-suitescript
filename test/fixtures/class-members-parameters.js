/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// A class member's own parameter is not the function's around it that has the same name.
define(["N/record", "N/log"], (record, log) => {
  class Store {
    constructor(record) {
      this.first = record.load("a", "b");
    }
    read(record) {
      return record.load("a", "b");
    }
    static all(record) {
      for (const id of [1, 2]) record.load({ id, type: "customer" });
    }
    set current(record) {
      record.load("a", "b");
    }
    own() {
      return record.load("a", "b"); // reported by noPositionalOptions
    }
  }
  const onRequest = (context) => {
    class Client {
      send(context) {
        log.debug("sent", context.request.headers);
      }
      set last(context) {
        log.debug("last", context.request.headers);
      }
      received() {
        log.debug("received", context.request.headers); // reported by noSensitiveLog
      }
    }
    return [Client, Store];
  };
  return { onRequest };
});
