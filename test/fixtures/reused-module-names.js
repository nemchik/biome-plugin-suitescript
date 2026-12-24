/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// A local that reuses the name of a `define` parameter is not the module. Only the lines
// marked "reported" read the parameter.
define(["N/record", "N/log", "./store"], (record, log, store) => {
  const first = () => record.load("a", "b"); // reported by noPositionalOptions
  {
    const record = store.open();
    record.load("a", "b");
    for (const id of [1, 2]) record.load({ id, type: "customer" });
    store.last = record.Type.LOCAL;
  }
  {
    let record;
    record = store.open();
    record.load("a", "b");
  }
  {
    class record {
      static load() {}
    }
    record.load("a", "b");
  }
  {
    const { record } = store;
    record.load("a", "b");
  }
  {
    const {
      open: [record = store],
    } = store;
    record.load("a", "b");
  }
  for (const record of store.all) {
    record.load("a", "b");
    record.load({ id: 1, type: "customer" });
  }
  for (let record = store.first; record.load("a", "b"); record = record.next);
  for (const record in store) record.load("a", "b");
  try {
    store.open();
  } catch (record) {
    record.load("a", "b");
  }
  try {
    store.open();
  } catch ({ record }) {
    record.load("a", "b");
  }
  const Named = class record {
    static first = record.load("a", "b");
  };

  const onRequest = (context) => {
    {
      const log = store.logger;
      log.debug("only a title");
      log.debug("sent", context.request.headers);
    }
    const write = (log) => log.debug("only a title");
    require(["N/log"], (log) => {
      log.debug("only a title"); // reported by preferLogDetails
    });
    log.debug("only a title"); // reported by preferLogDetails
    log.debug("sent", context.request.headers); // reported by noSensitiveLog
    for (const id of [1, 2]) record.load({ id, type: "customer" }); // reported by noLookupInLoop
    return [first, Named, write, record.Type.WRONG]; // reported by noInvalidEnumMember
  };
  return { onRequest };
});
