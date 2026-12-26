// The build nests this define in its own, which was not tested, so noWrongScriptTypeModules reports both.
/**
 * @NApiVersion 2.1
 * @NScriptType CustomTool
 */
import * as llm from "N/llm";

define(["N/sftp"], (sftp) => ({ lookup: async () => [llm, sftp].length }));
