// TypeScript's `import x = require()` makes the file a module, which its build wraps in a
// define: the top-level require runs inside that define (#352).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import runtime = require("N/runtime");
require(["N/log"], (log) => log.debug(runtime.envType));
