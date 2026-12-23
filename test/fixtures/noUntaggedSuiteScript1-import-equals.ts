// `import x = require()` is module syntax, so this is no SuiteScript 1.0 script (#352).
import helper = require("./helper");
helper.run(nlapiGetFieldValue("entity"));
