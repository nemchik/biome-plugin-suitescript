// A build puts the first two imports in the define's list. It may drop the third.
/**
 * @NApiVersion 2.1
 * @NScriptType CustomTool
 */
import * as llm from "N/llm";
import "N/sftp";
import {} from "N/llm";

export const lookup = async () => typeof llm.generateText;
