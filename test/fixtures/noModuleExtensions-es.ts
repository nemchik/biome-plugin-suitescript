// An ES module that imports an N/ module is SuiteScript: its `require` is reported.
import * as record from "N/record";

export const load = () => require("./helper.js").run(record);
