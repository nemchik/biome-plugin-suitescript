/**
 * Which names and values do the enums hold that Oracle's unit testing stubs
 * lack or leave empty? module-member-gaps counted the keys of some and read no
 * value.
 *
 * Each module is loaded with its own `require` call inside `run()`, never as a
 * `define` dependency, so one that fails to load cannot stop the host from
 * loading. For each enum, `sameAsName` lists the names whose value is the name
 * itself and `values` holds the others. A nested object is read two levels
 * down. The two `Currency` enums depend on the account's currencies, so they
 * give only a count and the shape of the entries, and a name or value holding
 * a custom object's script id is counted, not printed.
 *
 * `N/action` and `N/sftp` are in module-enum-entries-writing, because the package
 * counts them as writing modules. `N/crypto/certificate`'s `HashAlg` is left
 * out: crypto-hmac-algorithms has its values.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @contradiction C-032
 */
define([], () => ({
  run() {
    const result = {};
    const CUSTOM = /cust(?:om[a-z]*|body|col|entity|item|list|record)_/i;
    const plain = (value, depth) => {
      if (value === undefined) return "undefined";
      if (typeof value === "function") return "a function";
      if (value === null || typeof value !== "object") return value;
      if (depth === 0) return "an object";
      const out = {};
      for (const key of Object.keys(value)) {
        try {
          out[key] = plain(value[key], depth - 1);
        } catch (e) {
          out[key] = `THROWS: ${e.name}: ${e.message}`;
        }
      }
      return out;
    };
    const describe = (value, shapeOnly) => {
      const type = typeof value;
      if (value === undefined || value === null) return String(value);
      if (type !== "object" && type !== "function") return { type, value };
      const names = Object.keys(value);
      const out = { count: names.length, type };
      if (shapeOnly) {
        out.namesAreThreeCapitals = names.every((n) => /^[A-Z]{3}$/.test(n));
        out.valuesAreTheNames = names.every((n) => value[n] === n);
        return out;
      }
      out.sameAsName = [];
      out.values = {};
      let custom = 0;
      for (const name of names) {
        let entry;
        try {
          entry = plain(value[name], 2);
        } catch (e) {
          entry = `THROWS: ${e.name}: ${e.message}`;
        }
        if (CUSTOM.test(name) || CUSTOM.test(JSON.stringify(entry))) {
          custom += 1;
        } else if (entry === name) out.sameAsName.push(name);
        else out.values[name] = entry;
      }
      if (custom > 0) out.customNotPrinted = custom;
      return out;
    };
    /** Runs one require and describes the enums, or says why it could not. */
    const check = (label, names, load) => {
      const out = { loaded: "neither, before require returned" };
      result[label] = out;
      try {
        load(
          (module) => {
            out.loaded = "success";
            for (const name of names) {
              try {
                out[name] = describe(module[name], name === "Currency");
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

    check("N/error", ["Type"], (ok, fail) => require(["N/error"], ok, fail));
    check(
      "N/format/i18n",
      [
        "Country",
        "Currency",
        "PhoneFieldMaxLength",
        "PhoneNumberFormatType",
        "SubsidiaryCountry",
      ],
      (ok, fail) => require(["N/format/i18n"], ok, fail),
    );
    check(
      "N/query",
      [
        "MetadataProvider",
        "Operator",
        "RelativeDateRange",
        "SortLocale",
        "Type",
      ],
      (ok, fail) => require(["N/query"], ok, fail),
    );
    check("N/record", ["Event"], (ok, fail) => require(["N/record"], ok, fail));
    check("N/recordContext", ["ContextType"], (ok, fail) =>
      require(["N/recordContext"], ok, fail),
    );
    check("N/runtime", ["ContextType"], (ok, fail) =>
      require(["N/runtime"], ok, fail),
    );
    check(
      "N/workbook",
      [
        "ChildNodesSelector",
        "ComparisonType",
        "ConstantType",
        "Currency",
        "DateTimeHierarchy",
        "DateTimeProperty",
        "DescendantOrSelfNodesSelector",
        "ExpressionType",
        "TemporalUnit",
      ],
      (ok, fail) => require(["N/workbook"], ok, fail),
    );
    return result;
  },
}));
