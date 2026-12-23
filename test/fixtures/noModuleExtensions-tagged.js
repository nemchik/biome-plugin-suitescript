/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
// The file is a script, so a `require` outside its `define` is reported too.
const load = () => require("./helper.js");
define([], () => ({ onRequest: () => load() }));
