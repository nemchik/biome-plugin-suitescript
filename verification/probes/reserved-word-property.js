/**
 * Is a reserved word as a property name (`{ extends: 1 }`) a SyntaxError in a
 * 2.1 server script? Oracle says yes; ECMAScript 5.1 and later allow it, and
 * Biome parses it (C-027; D-01 in docs/research/suitescript-2-0-vs-2-1.md).
 * Every case is compiled from a string with `new Function`: a syntax error in
 * a probe file would fail the whole deploy. The binding cases (`var extends`)
 * are errors in any modern engine and are the control. If the "Function
 * compiles" key throws, nothing here is evidence and the case needs a hand
 * check.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @contradiction C-027
 */
define([], () => ({
  run() {
    const result = {};
    const t = (key, fn) => {
      try {
        result[key] = fn();
      } catch (e) {
        result[key] = `THROWS: ${e.name}: ${e.message}`;
      }
    };
    t("engine", () => ({
      graal: typeof Graal,
      guess:
        typeof Object.prototype.toSource === "function"
          ? "2.0"
          : typeof Promise === "function"
            ? "2.1"
            : "unknown",
      promise: typeof Promise,
      toSource: typeof Object.prototype.toSource,
    }));
    t("Function compiles", () => new Function("return 1")());
    const cases = {
      "binding: var extends": "var extends = 1; return extends",
      "binding: var let (sloppy)": "var let = 1; return let",
      "member: o.class": "var o = {}; o.class = 1; return o.class",
      "property: { class: 1 }.class": "return ({ class: 1 }).class",
      "property: { default: 1 }.default": "return ({ default: 1 }).default",
      "property: { extends: 1 }.extends": "return ({ extends: 1 }).extends",
      "property: { import: 1 }.import": "return ({ import: 1 }).import",
      "property: { super: 1 }.super": "return ({ super: 1 }).super",
    };
    for (const key of Object.keys(cases)) {
      t(key, () => new Function(cases[key])());
    }
    return result;
  },
}));
