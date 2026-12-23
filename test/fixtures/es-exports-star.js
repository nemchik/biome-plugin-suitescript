// `export *` can only add names, so the ones that can be read still imply a Suitelet: the file
// lacks its @NScriptType, its code is server code, and it is no library, whose call at module
// scope noRefusedModuleScopeCalls would report (#352).
import * as search from "N/search";
const found = search.create({ type: "customer" }).run().getRange({ start: 0, end: 1 });
export const onRequest = () => window.alert(found);
export * from "./impl";
