// A built-in module named with `.js`: an error for each, as only one of its two names may
// load. noUnknownModuleDependency reports only the names NetSuite does not have.
define(["require", "N/compress.js", "N/bogus.js", "N/types.js", "./lib.js"], (req, compress, bogus, types, lib) => {
  require(["N/ui/serverWidget.js", "N/file"], () => {});
  const xml = req("N/xml.js");
  return { bogus, compress, lib, types, xml };
});
define(["N/file.js", "N/bogusToo.js"], (file, bogus) => ({ bogus, file }));
