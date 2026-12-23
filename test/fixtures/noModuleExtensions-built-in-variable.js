// The list of a `define` in a variable: the built-in module's `.js` name is reported once,
// by noModuleExtensions. noUnknownModuleDependency reports only `N/bogus.js`.
const deps = ["N/file.js", "N/bogus.js", "./lib.js"];
define(deps, (file, bogus, lib) => ({ bogus, file, lib }));
