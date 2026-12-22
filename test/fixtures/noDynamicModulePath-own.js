// A project's own `require` loads no module. Nothing is reported.
define(["N/log", "N/record"], (log, record) => {
  const checks = {
    // A parameter.
    check: (require, value) => require(value),
    // A variable.
    run(value) {
      const require = (condition) => condition || log.error("missing", "");
      return require(value);
    },
    // A function declaration.
    validate(value) {
      function require(field) {
        return record.create({ type: field });
      }
      return require([value]);
    },
  };
  return checks;
});
// A define() callback parameter named `require` that another module fills.
define(["./checks"], (require) => require(location.href));
