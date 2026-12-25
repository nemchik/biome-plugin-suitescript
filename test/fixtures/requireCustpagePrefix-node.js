// Not reported: a Node file, with nothing of SuiteScript in it.
const { readFileSync } = require("node:fs");
exports.addFields = (context) => context.form.addField({ id: "foo", label: readFileSync("a", "utf8") });
