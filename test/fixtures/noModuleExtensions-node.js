// A Node file, not SuiteScript: its `require` is Node's, where `.js` may be needed.
// Nothing is reported.
const settings = require("./settings.js");
module.exports = {
  ...require("shared-config/base.js"),
  settings,
};
