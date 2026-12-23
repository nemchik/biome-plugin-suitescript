/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
// Names of N/ modules that the file gives to something else. Nothing is reported.
define(["N/runtime", "./store"], (runtime, store) => {
  const search = store.index();
  const { record } = store;
  const query = { runSuiteQL: (options) => options };
  const local = (ids) => {
    for (const id of ids) {
      search.create({ id });
      record.load({ id });
      query.runSuiteQL({ query: id });
    }
  };
  const parameter = (record, ids) => ids.map((id) => record.load(id));
  const callback = (stores, ids) =>
    stores.forEach((record) => {
      for (const id of ids) record.load(id);
    });
  let later;
  const assigned = (ids) => {
    later = store.open();
    for (const id of ids) later.load(id);
  };
  const execute = () => runtime.getCurrentScript() && [local, parameter, callback, assigned];
  return { execute };
});
