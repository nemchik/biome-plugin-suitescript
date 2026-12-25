/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
import own, { rows } from "./own";
import * as tools from "./tools";

const { table } = tools;

class Job {
  each() {
    // Not reported: this class's own run().
    this.run().each((row) => {
      own.add(row);
    });
  }
  run() {
    return rows;
  }
}

// Not reported: a range of the project's own objects.
export function getInputData() {
  if (own.ready) return own.getRange(1);
  const some = rows.getRange(1);
  return some;
}
export function map(context) {
  new Job().each();
  tools.run().each((row) => context.write(row));
  if (table.findSublistLineWithValue("a") > 0) return;
}
