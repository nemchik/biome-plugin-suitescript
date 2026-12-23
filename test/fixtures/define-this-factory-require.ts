// The `require` that `define` passes a factory with no dependency list, after a TypeScript
// `this` parameter. The comments name what each rule reports.
define(function (this: any, req: any, exports: any) {
  exports.x = req("./x.js"); // noModuleExtensions
  exports.load = (path: string) => req(path); // noDynamicModulePath
  exports.other = exports("./y.js"); // not `require`
});
