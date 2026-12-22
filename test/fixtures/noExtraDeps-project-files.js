// Only an unused N/ module is reported: a project file may be loaded for its side effects.
define(["N/record", "./polyfill", "/SuiteScripts/setup", "N/search", "require"], (record) => ({
  load: () => record.load({ id: 1, type: "customer" }),
}));
define(["./setup"], () => ({}));
define(["N/log"], () => ({}));
define(["N/log", "./register"], function () {
  return {};
});
