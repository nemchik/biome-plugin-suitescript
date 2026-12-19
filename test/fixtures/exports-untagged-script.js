// No tags, returns a Suitelet entry point and also lists `exports`: a script missing
// its tags (requireScriptType), not a library, so its module-scope call stays with
// noModuleScopeApiCalls.
define(["exports", "N/record"], (exports, record) => {
  const draft = record.create({ type: "customer" });
  const onRequest = () => draft;
  return { onRequest };
});
