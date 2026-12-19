/**
 * @NApiVersion 2.x
 */
// A library runs on the engine of the script that loads it, not its own tag, so its
// record.Type read is reported like a 2.1 library's (unrunnable-entry-scripts, sixth round).
define(["N/record"], function (record) {
  var TYPES = { so: record.Type.SALES_ORDER };
  return { TYPES: TYPES };
});
