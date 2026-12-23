// A re-exported name is a runtime export: the file is a Suitelet with no @NScriptType (#352).
import "N/runtime";
export { onRequest } from "./impl";
