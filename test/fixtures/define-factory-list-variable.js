// Nothing is reported: a list in a variable is read only beside an inline factory.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
const modules = ["N/notReal", "N/currentRecord"];
const factory = () => ({ onRequest: () => {} });
define(modules, factory);
