// An ES module that is not SuiteScript, with its own `record` and `search`. Nothing is
// reported.
import { record } from "./store.js";
import search from "./search.js";

export function read(ids, makeStore) {
  const query = makeStore();
  for (const id of ids) {
    record.load(id);
    search.create(id);
    query.runSuiteQL(id);
  }
}
