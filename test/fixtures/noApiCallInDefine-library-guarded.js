/**
 * @NApiVersion 2.1
 */
// Calls that do not always run while the define callback runs stay with
// noModuleScopeApiCalls, in a library as in a script.
define(["N/record", "N/runtime"], (record, runtime) => {
  let caught;
  try {
    caught = record.create({ type: "customer" });
  } catch (e) {
    caught = e.name;
  }
  const maybe = runtime.envType === "PRODUCTION" ? record.create({ type: "vendor" }) : null;
  if (!caught) return { caught };
  const late = record.create({ type: "contact" });
  return { caught, maybe, late };
});
