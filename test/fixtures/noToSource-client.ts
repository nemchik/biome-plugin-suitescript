/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
import type { EntryPoints } from "N/types";

export const pageInit = (context: EntryPoints.Client.pageInitContext) => {
  console.log((context.currentRecord as any).toSource());
};
