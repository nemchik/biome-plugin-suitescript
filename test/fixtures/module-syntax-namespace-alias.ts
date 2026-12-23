// `import x = A.b` names a namespace's member and makes no module: the top-level require
// stands in place of a define (#352).
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import Level = Shared.Level;
require(["N/log"], (log) => log.debug(Level));
