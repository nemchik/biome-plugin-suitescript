// A compiler drops an import used only as a type, so only the side-effect import is sure to load.
/**
 * @NApiVersion 2.1
 * @NScriptType CustomTool
 */
import * as llm from "N/llm";
import "N/sftp";
import type { Connection } from "N/sftp";
// Neither rule reads a re-export.
export * from "N/sftp";

export const lookup = async (connection?: Connection) => [typeof llm.generateText, connection];
