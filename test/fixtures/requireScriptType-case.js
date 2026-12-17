// Oracle's SDF plug-in template writes the value in lower case, and Oracle says it
// isn't case sensitive. SDF rejects `@NScriptType suitelet` (C-041), but values
// match without regard to case until the maintainer decides (#236).
/**
 * @NApiVersion 2.1
 * @NScriptType plugintypeimpl
 */
define([], () => ({}));
