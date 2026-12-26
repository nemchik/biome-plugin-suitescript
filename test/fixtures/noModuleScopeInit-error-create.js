/** @NApiVersion 2.1 */
// create() from N/error works while define() runs, whatever the module is called.
define(["N/error", "N/runtime", "./errors"], (e, runtime, error) => {
  const ERRORS = {
    missing: e.create({ message: "Nothing found.", name: "NOTHING_FOUND" }),
    own: error.create({ name: "OWN" }), // the project's own module
  };
  const script = runtime.getCurrentScript(); // reported
  return { ERRORS, script };
});
