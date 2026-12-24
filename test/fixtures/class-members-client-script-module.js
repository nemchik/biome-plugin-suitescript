/**
 * @NApiVersion 2.1
 */
// No function is around these but the default export and the method themselves.
export default function addScript(form) {
  form.clientScriptFileId = 12;
  form.clientScriptModulePath = "./client.js"; // reported by noConflictingClientScriptProps
}

export class Pages {
  byPath(form) {
    form.clientScriptModulePath = "./client.js";
  }
  byId(form) {
    form.clientScriptFileId = 12;
  }
  both(form) {
    form.clientScriptFileId = 12;
    form.clientScriptModulePath = "./client.js"; // reported by noConflictingClientScriptProps
  }
}
