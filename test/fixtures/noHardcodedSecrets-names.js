/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define([], () => {
  const execute = () => {
    // Reported: parentheses around the value change nothing.
    const password = ("example-value");
    // Reported: a quoted key, a property and a variable assigned later.
    const options = { "secret": "example-value" };
    options.apiKey = "example-value";
    let pwd;
    pwd = "example-value";
    return [password, options, pwd];
  };
  return { execute };
});
