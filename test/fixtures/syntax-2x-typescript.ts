/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 */
// A TypeScript source tagged 2.x: the compiler removes `import`, `export` and (for an
// ES5 target) the arrow function, so NetSuite never sees them. The syntax rules skip it.
import log from "N/log";

export const onRequest = () => {
  log.debug({ title: "ran", details: "" });
};
