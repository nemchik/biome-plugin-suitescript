/**
 * Which ECMAScript level does a 2.1 server script support? Oracle's SuiteScript
 * 2.1 reserved-words subsection says 2.1 "supports a newer ECMAScript version
 * (ECMAScript 2023)" (spec #192, user story 20). Built-ins are read with
 * `typeof`. Syntax is compiled from a string with `new Function`, never
 * written in this file: syntax the engine rejects in a probe file fails the
 * whole deploy. The first keys say whether `Function` and `eval` compile code
 * at all; if not, every syntax key reports the same error and the syntax
 * level needs a hand check.
 *
 * No rule or contradiction yet: #232 records it.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @tooling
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
    // biome-ignore lint/security/noGlobalEval: the probe asks whether eval runs at all.
    t("eval compiles", () => eval("1 + 1"));
    t("Graal.versionECMAScript", () =>
      typeof Graal === "object" ? Graal.versionECMAScript : "no Graal",
    );

    // Syntax, by the edition that introduced it. Each body returns a value.
    const syntax = {
      "2015 arrow": "return (() => 1)()",
      "2015 class": "class A { m() { return 1 } } return new A().m()",
      "2015 destructuring": "const { a } = { a: 1 }; return a",
      "2016 exponent": "return 2 ** 3",
      "2017 async function": "async function f() {} return typeof f",
      "2017 trailing comma in parameters":
        "function f(a,) { return a } return f(1)",
      "2018 async generator": "async function* g() {} return typeof g",
      "2018 object spread": "return ({ ...{ a: 1 } }).a",
      "2018 regex dotAll flag": "return /a.b/s.test('a\\nb')",
      "2018 regex lookbehind": "return /(?<=a)b/.test('ab')",
      "2018 regex named groups": "return /(?<y>\\d)/.exec('1').groups.y",
      "2019 optional catch binding":
        "try { throw 1 } catch { return 'caught' }",
      "2020 BigInt literal": "return typeof 10n",
      "2020 nullish coalescing": "return null ?? 1",
      "2020 optional chaining": "return ({ a: { b: 1 } }).a?.b",
      "2021 logical assignment": "let a = 0; a ||= 1; return a",
      "2021 numeric separator": "return 1_000",
      "2022 class fields": "class A { x = 1 } return new A().x",
      "2022 class static block":
        "class A { static y; static { A.y = 1 } } return A.y",
      "2022 private field in":
        "class A { #p = 1; static has(o) { return #p in o } } return A.has(new A())",
      "2022 private methods":
        "class A { #m() { return 1 } n() { return this.#m() } } return new A().n()",
      "2024 regex v flag": "return /[\\p{L}--[a-z]]/v.test('A')",
      "2025 duplicate named groups":
        "return /(?<y>a)|(?<y>b)/.exec('b').groups.y",
      "2025 regex modifiers": "return /(?i:a)b/.test('Ab')",
    };
    for (const key of Object.keys(syntax)) {
      t(`syntax ${key}`, () => {
        const value = new Function(syntax[key])();
        return typeof value === "bigint" ? String(value) : value;
      });
    }

    // Built-ins, by the edition that introduced them.
    t("builtins", () => ({
      "2017 Object.entries": typeof Object.entries,
      "2017 String.prototype.padStart": typeof "".padStart,
      "2019 Array.prototype.flat": typeof [].flat,
      "2019 Object.fromEntries": typeof Object.fromEntries,
      "2020 BigInt": typeof BigInt,
      "2020 globalThis": typeof globalThis,
      "2020 Promise.allSettled": typeof Promise.allSettled,
      "2020 String.prototype.matchAll": typeof "".matchAll,
      "2021 Promise.any": typeof Promise.any,
      "2021 String.prototype.replaceAll": typeof "".replaceAll,
      "2021 WeakRef": typeof WeakRef,
      "2022 Array.prototype.at": typeof [].at,
      "2022 Error cause": (() => {
        try {
          return new Error("m", { cause: 1 }).cause === 1;
        } catch (e) {
          return `THROWS: ${e.name}`;
        }
      })(),
      "2022 Object.hasOwn": typeof Object.hasOwn,
      "2023 Array.prototype.findLast": typeof [].findLast,
      "2023 Array.prototype.toSorted": typeof [].toSorted,
      "2023 Array.prototype.with": typeof [].with,
      "2024 Map.groupBy": typeof Map.groupBy,
      "2024 Object.groupBy": typeof Object.groupBy,
      "2024 Promise.withResolvers": typeof Promise.withResolvers,
      "2024 String.prototype.isWellFormed": typeof "".isWellFormed,
      "2025 Float16Array": typeof Float16Array,
      "2025 Iterator": typeof Iterator,
      "2025 Promise.try": typeof Promise.try,
      "2025 RegExp.escape": typeof RegExp.escape,
      "2025 Set.prototype.union": typeof new Set().union,
    }));
    return result;
  },
}));
