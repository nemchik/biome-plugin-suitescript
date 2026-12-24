/**
 * @NApiVersion 2.0
 * @NScriptType Restlet
 */
// What a class member or an accessor returns goes to the script's own code, not to the caller
// of the RESTlet.
define(["N/log"], (log) => {
  const get = (params) => {
    try {
      return params.missing.id;
    } catch (e) {
      class Note {
        constructor() {
          return { stack: e.stack };
        }
        text() {
          return JSON.stringify(e);
        }
        static all() {
          return e.stack;
        }
        get stack() {
          return e.stack;
        }
        set stack(_value) {
          return e.stack;
        }
      }
      const note = {
        get text() {
          return JSON.stringify(e);
        },
        set text(_value) {
          return "none";
        },
      };
      log.error("get", [new Note().text(), Note.all(), note.text]);
      return { error: e.stack }; // reported by noStackInResponse
    }
  };
  const post = (body) => {
    class Label {
      name() {
        return "name";
      }
    }
    return JSON.stringify([body, new Label().name()]); // reported by noRestletStringReturn
  };
  return { get, post };
});
