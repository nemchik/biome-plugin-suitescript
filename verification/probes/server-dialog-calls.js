/**
 * What do `alert`, `confirm` and `create` of `N/ui/dialog` do when a server
 * script calls them (#323)? Oracle marks the module client-only and says that a
 * module in a script type that does not support it causes an execution error, and
 * `noWrongScriptTypeModules` reports it as an error. But the module loads in a
 * RESTlet (server-promise-members), and what its methods then do is untested.
 *
 * Each case reports whether the call threw or what it returned. A Promise is
 * never awaited, since one that never settles ends the whole request (package
 * guide, Troubleshooting): the probe listens to it, gives it 200 turns of the
 * microtask queue, and says whether it settled by then. There is no timer in a
 * server script to wait longer with, so "pending" means only that.
 *
 * Controls: a member the module does not have, to show what a missing function
 * does, and `create` with bad buttons, for which Oracle documents two errors, to
 * show whether the call reaches the real implementation.
 *
 * `method` picks the calls: `all`, or one method alone if a call spoils the
 * response. The module is loaded with `require` inside `run()`, never as a
 * `define` dependency, so a failed load cannot take the runner down. No
 * permission; it returns no account data.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @param method ^(all|alert|confirm|create)$
 * @rule noWrongScriptTypeModules
 */
define([], () => ({
  async run({ method }) {
    const TURNS = 200;
    const result = {};
    // Engine report: docs/verification/automation.md, "Engine report".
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

    const describeError = (e) =>
      `${e?.name}: ${String(e?.message ?? e).slice(0, 300)}`;
    let dialog;
    result.loaded = "neither callback ran before require returned";
    try {
      require(["N/ui/dialog"], (module) => {
        dialog = module;
        result.loaded = "success";
      }, (e) => {
        result.loaded = `error: ${describeError(e)}`;
      });
    } catch (e) {
      result.loaded = `THROWS: ${describeError(e)}`;
    }
    if (!dialog) return result;

    const text = { message: "probe", title: "probe" };
    const button = { label: "OK", value: 1 };
    const CASES = [
      ["alert", "alert, title and message", (d) => d.alert(text)],
      ["alert", "alert, no argument", (d) => d.alert()],
      ["confirm", "confirm, title and message", (d) => d.confirm(text)],
      ["confirm", "confirm, no argument", (d) => d.confirm()],
      [
        "create",
        "create, one button",
        (d) => d.create({ ...text, buttons: [button] }),
      ],
      ["create", "create, no buttons", (d) => d.create(text)],
      [
        "create",
        "create, buttons not an array (control)",
        (d) => d.create({ ...text, buttons: "OK" }),
      ],
      [
        "create",
        "create, a button without a value (control)",
        (d) => d.create({ ...text, buttons: [{ label: "OK" }] }),
      ],
    ];

    for (const name of ["alert", "confirm", "create"]) {
      result[`typeof ${name}`] = typeof dialog[name];
    }
    try {
      dialog.ssvNoSuchMethod(text);
      result["a method that does not exist (control)"] = "returned";
    } catch (e) {
      result["a method that does not exist (control)"] =
        `THROWS: ${describeError(e)}`;
    }

    const watched = [];
    for (const [of, name, call] of CASES) {
      if (method !== "all" && method !== of) continue;
      try {
        const value = call(dialog);
        if (typeof value?.then !== "function") {
          result[name] =
            `returned ${value === null ? "null" : typeof value}: ${String(value).slice(0, 80)}`;
          continue;
        }
        result[name] = `returned a Promise, pending after ${TURNS} turns`;
        watched.push(name);
        value.then(
          (settled) => {
            result[name] =
              `returned a Promise that resolved: ${typeof settled}: ${String(settled).slice(0, 80)}`;
          },
          (e) => {
            result[name] =
              `returned a Promise that REJECTS: ${describeError(e)}`;
          },
        );
      } catch (e) {
        result[name] = `THROWS: ${describeError(e)}`;
      }
    }
    // Gives settled Promises their callbacks, without waiting for the others.
    for (let turn = 0; watched.length > 0 && turn < TURNS; turn++) {
      await Promise.resolve();
    }
    // A copy, so a Promise that settles later cannot change the answer.
    return { ...result };
  },
}));
