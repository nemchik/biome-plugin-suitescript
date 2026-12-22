// A build script: no define() and no N/ import, so it is not SuiteScript.
const { readFileSync } = require("node:fs");
module.exports = (path) => readFileSync(path, "utf8");
