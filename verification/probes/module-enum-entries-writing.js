/**
 * Which values do `action.ALL_QUALIFIED_INSTANCES`, `sftp.Sort` and the five
 * `N/sftp` port and timeout constants hold? Oracle's unit testing stubs lack
 * them or leave them empty; module-member-gaps read only the constants' type.
 * The other half of module-enum-entries.
 *
 * A writing probe only because the package counts both modules as writing
 * (package guide, Modules). It reads properties, calls nothing and writes
 * nothing.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @contradiction C-032
 */
define([], () => ({
  run() {
    const result = {};
    const plain = (value) => {
      if (value === undefined) return "undefined";
      if (typeof value === "function") return "a function";
      if (value === null || typeof value !== "object") return value;
      return Object.fromEntries(
        Object.keys(value).map((key) => {
          const entry = value[key];
          const nested = entry !== null && typeof entry === "object";
          return [key, nested ? "an object" : entry];
        }),
      );
    };
    const check = (label, names, load) => {
      const out = { loaded: "neither, before require returned" };
      result[label] = out;
      try {
        load(
          (module) => {
            out.loaded = "success";
            for (const name of names) {
              try {
                out[name] = plain(module[name]);
              } catch (e) {
                out[name] = `THROWS: ${e.name}: ${e.message}`;
              }
            }
          },
          (e) => {
            out.loaded = `error: ${e?.name}: ${e?.message}`;
          },
        );
      } catch (e) {
        out.loaded = `THROWS: ${e.name}: ${e.message}`;
      }
    };
    check("N/action", ["ALL_QUALIFIED_INSTANCES"], (ok, fail) =>
      require(["N/action"], ok, fail),
    );
    check(
      "N/sftp",
      [
        "DEFAULT_PORT_NUMBER",
        "MAX_CONNECT_TIMEOUT",
        "MAX_PORT_NUMBER",
        "MIN_CONNECT_TIMEOUT",
        "MIN_PORT_NUMBER",
        "Sort",
      ],
      (ok, fail) => require(["N/sftp"], ok, fail),
    );
    return result;
  },
}));
