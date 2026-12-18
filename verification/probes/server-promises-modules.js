/**
 * Do `N/file`, `N/email` and `N/render` promise APIs work in a 2.1 server
 * script? Oracle's 2.0/2.1 differences page says server-side promises work
 * only in `N/dataStore`, `N/http`, `N/https`, `N/llm`, `N/query`, `N/search`
 * and `N/transaction`, and that other modules' promise APIs result in an
 * error (C-043); `N/record`'s promises resolved anyway (server-promises-record).
 * This lists which functions of the three modules carry a `.promise` member,
 * then calls one promise API of each:
 *
 * - `N/file`: a plain-text file in the scratch folder, named with the run's
 *   prefix, saved with `File.save.promise`, loaded with `file.load.promise` and
 *   deleted with `file.delete.promise` (each step falls back to the synchronous
 *   call when its promise is missing, so the next step still runs).
 * - `N/email`: `email.send.promise` sends one message to the user the probe
 *   runs as (the author and the only recipient, by internal id, so no address
 *   is in this file), with the run's scratch prefix in the subject. The first
 *   run used author -1 and the promise rejected with the same
 *   INSUFFICIENT_PERMISSION ("Vicarious emails") as the synchronous call, so
 *   the member exists but was not seen to resolve; sending as the running user
 *   needs no such permission. No synchronous control is sent.
 * - `N/render`: `render.xmlToPdf.promise` on a one-line document.
 *
 * A writing probe because `N/file` and `N/email` are writing modules; the
 * scratch folder's permission comes with `@writes`. It returns plain values
 * only, never a file id, a file's contents or a record.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @rule noServerPromiseUnsupported
 * @contradiction C-043
 */
define(["N/email", "N/file", "N/render", "N/runtime"], (
  email,
  file,
  render,
  runtime,
) => ({
  async run(_params, context) {
    const result = {};
    try {
      result.engine = {
        graal: typeof Graal,
        guess:
          typeof Object.prototype.toSource === "function"
            ? "2.0"
            : typeof Promise === "function"
              ? "2.1"
              : "unknown",
        promise: typeof Promise,
        toSource: typeof Object.prototype.toSource,
      };
    } catch (e) {
      result.engine = `THROWS: ${e.name}: ${e.message}`;
    }
    // The functions of a module that carry a `.promise` function, sorted.
    const promised = (module) => {
      try {
        return Object.keys(module)
          .filter((key) => typeof module[key]?.promise === "function")
          .sort();
      } catch (e) {
        return `THROWS: ${e.name}: ${e.message}`;
      }
    };
    result["with .promise"] = {
      "N/email": promised(email),
      "N/file": promised(file),
      "N/render": promised(render),
    };
    // Runs one promise call and records how it ended. Gives `{ ok, value }`;
    // `value` is used by the next step and never returned.
    const step = async (key, start, describe) => {
      let promise;
      try {
        promise = start();
      } catch (e) {
        result[key] = `THROWS: ${e.name}: ${e.message}`;
        return { ok: false };
      }
      if (!promise || typeof promise.then !== "function") {
        result[key] = `returned ${typeof promise}, not a Promise`;
        return { ok: false };
      }
      try {
        const value = await promise;
        result[key] = { resolved: describe(value) };
        return { ok: true, value };
      } catch (e) {
        result[key] = `REJECTS: ${e?.name}: ${e?.message}`;
        return { ok: false };
      }
    };
    // Runs the promise form when it exists, else the synchronous call, so a
    // later step still gets its input. Gives `{ ok, value }` like `step`.
    const promiseOrSync = async (key, owner, name, options, describe) => {
      if (typeof owner[name]?.promise === "function") {
        return step(key, () => owner[name].promise(options), describe);
      }
      result[key] =
        `no .promise member (typeof ${typeof owner[name]?.promise})`;
      try {
        return { ok: true, value: owner[name](options) };
      } catch (e) {
        result[`${key}: synchronous call`] = `THROWS: ${e.name}: ${e.message}`;
        return { ok: false };
      }
    };

    // N/file
    let created;
    try {
      created = file.create({
        contents: "server-promises-modules",
        fileType: file.Type.PLAINTEXT,
        folder: context.scratch.folderId,
        name: `${context.scratch.prefix}promise.txt`,
      });
      result["file.create"] = "ok";
    } catch (e) {
      result["file.create"] = `THROWS: ${e.name}: ${e.message}`;
    }
    if (created) {
      const saved = await promiseOrSync(
        "File.save.promise",
        created,
        "save",
        undefined,
        (id) => `an id of type ${typeof id}`,
      );
      if (saved.ok) {
        const id = saved.value;
        await promiseOrSync(
          "file.load.promise",
          file,
          "load",
          { id },
          (loaded) => `name matches: ${loaded?.name === created.name}`,
        );
        await promiseOrSync(
          "file.delete.promise",
          file,
          "delete",
          { id },
          (value) => `resolved to ${typeof value}`,
        );
      }
    }

    // N/email: one message to the running user, from the running user.
    const user = runtime.getCurrentUser().id;
    result["running user id is a number"] = typeof user === "number";
    const mail = {
      author: user,
      body: "suitescript-verify probe server-promises-modules: safe to delete",
      recipients: [user],
      subject: `${context.scratch.prefix}server-promises-modules`,
    };
    if (typeof email.send?.promise === "function") {
      await step(
        "email.send.promise",
        () => email.send.promise(mail),
        (value) => `resolved to ${typeof value}`,
      );
    } else {
      result["email.send.promise"] =
        `no .promise member (typeof ${typeof email.send?.promise})`;
    }

    // N/render
    const xmlString =
      '<?xml version="1.0"?>\n<!DOCTYPE pdf PUBLIC "-//big.faceless.org//report" "report-1.1.dtd">\n<pdf><body>x</body></pdf>';
    if (typeof render.xmlToPdf?.promise === "function") {
      await step(
        "render.xmlToPdf.promise",
        () => render.xmlToPdf.promise({ xmlString }),
        (pdf) => `fileType ${pdf?.fileType}`,
      );
    } else {
      result["render.xmlToPdf.promise"] =
        `no .promise member (typeof ${typeof render.xmlToPdf?.promise})`;
      try {
        const pdf = render.xmlToPdf({ xmlString });
        result["render.xmlToPdf (synchronous control)"] =
          `fileType ${pdf?.fileType}`;
      } catch (e) {
        result["render.xmlToPdf (synchronous control)"] =
          `THROWS: ${e.name}: ${e.message}`;
      }
    }
    return result;
  },
}));
