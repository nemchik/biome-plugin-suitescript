// An import type makes the file an ES module too, so its build also nests the define in its own.
/**
 * @NApiVersion 2.1
 * @NScriptType CustomTool
 */
import type { Connection } from "N/sftp";

define(["N/llm"], (llm: unknown) => ({ lookup: async (connection?: Connection) => [llm, connection].length }));
