import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { FIXTURES, lint, lintProject } from "../scripts/diagnostics.ts";
import { CASES, RULES } from "../scripts/rule-sources.ts";
import { SERVER_PROMISE_MEMBERS } from "../src/lib/server-promise-members.ts";
import { TRANSACTION_TYPES } from "../src/lib/transaction-types.ts";
import { TYPINGS } from "../src/lib/typings-data.ts";
import {
  assertAll,
  assertNone,
  assertNotReports,
  assertReports,
  matching,
  messages,
  rule,
} from "./helpers.ts";

// Every test at once: lint() bounds how many Biome processes run.
describe("concurrent", { concurrency: true }, () => {
  for (const [name, fixture, expected] of CASES) {
    test(`${name} reports ${expected} in ${fixture}`, async () => {
      assert.equal((await lint(rule(name), fixture)).length, expected);
    });
  }

  // A message that names code must name it on one line, without the comments in it (#317).
  test("no rule's message holds a line break or a comment, on any fixture", async () => {
    const found = await lint(rule(...Object.keys(RULES)), FIXTURES);
    // Anything else is Biome's own, such as a fixture it cannot parse, which no rule reads.
    assert.deepEqual(
      found.filter((d) => d.category !== "plugin"),
      [],
    );
    assert.deepEqual(
      found
        // `//` that is not in a URL is a comment.
        .filter((d) => /[\r\n]|(?<!:)\/\/|\/\*/.test(d.message))
        .map((d) => `${d.file}:${d.line} ${JSON.stringify(d.message)}`),
      [],
    );
  });

  const NATIVE = "native.js";
  /** The categories Biome reports on native.js with a preset and no plugin. */
  const native = async (preset: string) =>
    (await lint([], NATIVE, { extend: [preset], pluginsOnly: false })).map(
      (d) => d.category,
    );

  test("the minimal config turns Biome's own rules off, so it reports only unrunnable files (ADR 0016)", async () => {
    assert.deepEqual(
      (await native("minimal")).filter((c) => c.startsWith("lint/")),
      [],
    );
  });

  test("the recommended config adds the Oracle-backed native rules", async () => {
    const found = await native("recommended");
    assert.ok(found.includes("lint/security/noGlobalEval"));
    assert.ok(found.includes("lint/suspicious/noAlert"));
    assert.ok(!found.some((c) => c.endsWith("/noVar")));
  });

  test("the strict config adds the modernizing rules", async () => {
    const found = await native("strict");
    assert.ok(found.includes("lint/suspicious/noVar"));
    assert.ok(found.includes("lint/suspicious/noAlert"));
  });

  test("the recommended preset reports a stack returned from a tagged RESTlet", async () => {
    const out = await lint(
      ["biome-plugin-suitescript/presets/recommended"],
      "noStackInResponse.js",
    );
    assert.equal(
      matching(out, /Do not send a stack trace to the client/).length,
      3,
    );
  });

  test("an object that a class member or an accessor returns names no entry point", async () => {
    for (const [name, fixture, line] of [
      ["noEntryPointPositionalParams", "entry-point-class-members.js", 50],
      ["noBeforeSubmitRecordReload", "entry-point-class-members-ue.js", 15],
      [
        "requireClientValidateReturn",
        "entry-point-class-members-client.js",
        17,
      ],
    ] as const)
      assert.deepEqual(
        (await lint(rule(name), fixture)).map((d) => d.line),
        [line],
      );
  });

  test("noEntryPointPositionalParams reports only the entry points the script never gives a second argument (#385)", async () => {
    for (const [shape, line] of [
      ["destructured", 9],
      ["outside", 10],
      ["rest", 9],
      ["this", 16],
    ] as const)
      assert.deepEqual(
        (
          await lint(
            rule("noEntryPointPositionalParams"),
            `noEntryPointPositionalParams-${shape}.js`,
          )
        ).map((d) => d.line),
        [line],
      );
  });

  test("noSensitiveLog leaves a value that is only tested", async () => {
    const out = await lint(rule("noSensitiveLog"), "noSensitiveLog-tested.js");
    assert.deepEqual(
      out.map((d) => d.line),
      [24, 25, 26, 27, 28, 29, 30, 31, 32],
    );
  });

  test("noStackInResponse says a caught error turned into a string may carry its stack, written or returned", async () => {
    const linesOf = async (fixture: string) =>
      matching(
        await lint(rule("noStackInResponse"), fixture),
        /turned into a string may carry its stack.*e\.message/,
      ).map((d) => d.line);
    assert.deepEqual(
      await linesOf("noStackInResponse-suitelet.js"),
      [16, 17, 18, 19, 20],
    );
    assert.deepEqual(
      await linesOf("noStackInResponse-text.js"),
      [11, 12, 13, 14, 15, 23, 32],
    );
    assert.deepEqual(await linesOf("noStackInResponse-text.ts"), [12, 13]);
  });

  test("noStackInResponse leaves a caught error's text that is only compared, read or logged", async () => {
    const out = await lint(
      rule("noStackInResponse"),
      "noStackInResponse-tested.js",
    );
    assert.deepEqual(
      out.map((d) => d.line),
      [13, 14, 15, 16, 17, 18, 44],
    );
  });

  test("noStackInResponse reports what a string method returns, unless the text is only tested", async () => {
    const out = await lint(
      rule("noStackInResponse"),
      "noStackInResponse-methods.js",
    );
    assert.deepEqual(
      out.map((d) => d.line),
      [
        14, 15, 16, 17, 18, 19, 20, 20, 21, 23, 24, 25, 27, 28, 28, 37, 38, 39,
        40, 41, 42, 43, 43,
      ],
    );
  });

  test("noRecordLoadForLookup's transaction types are all values of record.Type", () => {
    // Each member is its value in capitals with underscores (record.Type.SALES_ORDER).
    const values = new Set(
      TYPINGS["N/record"]?.enums.Type?.map((member) =>
        member.replaceAll("_", "").toLowerCase(),
      ),
    );
    assert.deepEqual(
      [...TRANSACTION_TYPES].filter((type) => !values.has(type)),
      [],
    );
  });

  test("noRecordLoadForLookup names the search column only for a load that reads createddate", async () => {
    const out = await lint(
      rule("noRecordLoadForLookup"),
      "noRecordLoadForLookup-columns.js",
    );
    assert.deepEqual(
      out.map((d) => [
        d.line,
        /createddate is datecreated there/.test(d.message),
      ]),
      [
        [33, true],
        [40, true],
        [44, false],
        [46, false],
      ],
    );
  });

  test("noUnsupportedServerPromise reports only a .promise the server does not have", async () => {
    const out = await lint(
      rule("noUnsupportedServerPromise"),
      "noUnsupportedServerPromise.js",
    );
    for (const callee of [
      "record.load",
      "email.send",
      "https.get",
      "action.find",
      "dataset.load",
      "currency.exchangeRate",
      "portlet.resize",
      "rec.save",
    ]) {
      assertNotReports(out, new RegExp(`${callee}\\.promise\\(\\) throws`));
    }
    assertReports(
      out,
      /file\.load\.promise\(\) throws a TypeError in server scripts: N\/file has no module-level promise members there\. Call file\.load\(\) instead\./,
    );
    assertReports(out, /render\.xmlToPdf\.promise\(\) throws a TypeError/);
    assertReports(
      out,
      /runtime\.getCurrentUser\.promise\(\) throws a TypeError in server scripts: N\/runtime has no module-level promise members/,
    );
    assertReports(
      out,
      /https\.createSecureString\.promise\(\) throws a TypeError/,
    );
    assertReports(
      out,
      /https\.createSecretKey\.promise\(\) throws a TypeError in server scripts: N\/https has module-level \.promise only on delete, get, post, put, request, requestRestlet, requestSuiteTalkRest, requestSuitelet there/,
    );
  });

  test("noUnsupportedServerPromise's list matches the server-promise-members probe's expected output", () => {
    const expected = JSON.parse(
      readFileSync(
        new URL(
          "../verification/probes/server-promise-members.expect.json",
          import.meta.url,
        ),
        "utf8",
      ),
    ) as { none: string[]; withPromise: Record<string, string[]> };
    const fromProbe: Record<string, string[]> = { ...expected.withPromise };
    for (const module of expected.none) fromProbe[module] = [];
    assert.deepEqual(
      Object.fromEntries(
        Object.entries(SERVER_PROMISE_MEMBERS).map(([m, f]) => [m, [...f]]),
      ),
      fromProbe,
    );
  });

  test("noSubrecordCommit names the standard-mode record whose subrecord lacks the method", async () => {
    const out = await lint(rule("noSubrecordCommit"), "noSubrecordCommit.js");
    assertReports(
      out,
      /A subrecord of a standard-mode record has no 'commit\(\)' \(it throws a TypeError\)/,
      "error",
    );
    assertReports(
      out,
      /A subrecord of a standard-mode record has no 'cancel\(\)' \(it throws a TypeError\)/,
      "error",
    );
  });

  test("Oracle runtime-failure rules fail the build", async () => {
    const error = await lint(rule("noSuiteQLTypeInSearch"), "r-server.js");
    assertReports(error, /./, "error");
  });

  test("noWeakHash fails the build on the calls verified to reject MD5 and SHA-1, and a SHA-1 certificate signer", async () => {
    const found = await lint(rule("noWeakHash"), "noWeakHash.js");
    assertAll(found, "error");
    assert.deepEqual(messages(found), [
      "crypto.createHash() rejects MD5 at runtime (HASHING_ALGORITHM_IS_NO_LONGER_VALID); use SHA256 or SHA512.",
      "crypto.createHash() rejects SHA-1 at runtime (HASHING_ALGORITHM_IS_NO_LONGER_VALID); use SHA256 or SHA512.",
      "crypto.createHash() rejects SHA-1 at runtime (HASHING_ALGORITHM_IS_NO_LONGER_VALID); use SHA256 or SHA512.",
      "crypto.createHmac() rejects MD5 at runtime (HASHING_ALGORITHM_IS_NO_LONGER_VALID); use SHA256 or SHA512.",
      "crypto.createHmac() rejects SHA-1 at runtime (HASHING_ALGORITHM_IS_NO_LONGER_VALID); use SHA256 or SHA512.",
      "crypto.createHmac() rejects MD5 at runtime (HASHING_ALGORITHM_IS_NO_LONGER_VALID); use SHA256 or SHA512.",
      "crypto.createHmac() rejects SHA-1 at runtime (HASHING_ALGORITHM_IS_NO_LONGER_VALID); use SHA256 or SHA512.",
      "certificate.createSigner() accepts SHA-1, but sign() rejects it at runtime (HASHING_ALGORITHM_IS_NO_LONGER_VALID); use SHA256 or SHA512.",
      "certificate.createSigner() accepts SHA-1, but sign() rejects it at runtime (HASHING_ALGORITHM_IS_NO_LONGER_VALID); use SHA256 or SHA512.",
      "certificate.createSigner() accepts SHA-1, but sign() rejects it at runtime (HASHING_ALGORITHM_IS_NO_LONGER_VALID); use SHA256 or SHA512.",
    ]);
  });

  test("noServerLocaleDateString warns that the server's time zone is used, not the user's", async () => {
    const found = await lint(
      rule("noServerLocaleDateString"),
      "noServerLocaleDateString.js",
    );
    assert.equal(found.length, 5);
    assert.equal(
      found[0]?.message,
      "toLocaleDateString() in a server script uses the server's time zone, not the user's time zone preference; use N/format's format.format() or pass an explicit timeZone option.",
    );
    assertAll(found, "warning");
  });

  test("noModuleScopeApiCalls fails the build on governed calls and leaves the ones verified to work", async () => {
    const found = await lint(
      rule("noModuleScopeApiCalls"),
      "r-module-scope.js",
    );
    assertAll(found, "error");
    assert.ok(
      messages(found).includes(
        "record.load() costs governance units, which a script does not have at module scope; call it from an entry point.",
      ),
    );
    assertReports(found, /^getRange\(\) on an N\/search object costs/);
    assertNotReports(found, /getCurrentScript|createColumn/);
  });

  test("noHardcodedAccountUrls names the ns-at= value, and the h= hash, that a URL carries", async () => {
    const lines = async (fixture: string, pattern: RegExp) =>
      matching(
        await lint(rule("noHardcodedAccountUrls"), fixture),
        pattern,
      ).map((d) => d.line);
    const nsAt = /carries an anti-tampering value \(ns-at=\)/;
    const hash = /carries an access hash \(h=\)/;
    assert.deepEqual(
      await lines("noHardcodedAccountUrls-ns-at.js", nsAt),
      [7, 8, 9, 10, 11],
    );
    assert.deepEqual(await lines("noHardcodedAccountUrls-ns-at.js", hash), []);
    assert.deepEqual(await lines("noHardcodedAccountUrls-hash.js", nsAt), []);
    assert.equal(
      (await lines("noHardcodedAccountUrls-hash.js", hash)).length,
      9,
    );
  });

  test("messages name a call or member split over lines on one line", async () => {
    const found = await lint(
      rule(
        "noBeforeSubmitRecordReload",
        "noConflictingClientScriptProps",
        "noDeprecatedMember",
        "noEntryPointPositionalParams",
        "noLookupInLoop",
        "noModuleScopeInit",
        "noRefusedModuleScopeCalls",
        "noUnsupportedServerPromise",
        "requireOptions",
      ),
      [
        "matrix-split-calls-user-event.js",
        "messages-split-calls.js",
        "noEntryPointPositionalParams-split.js",
        "noLookupInLoop-split-call.js",
      ],
    );
    for (const named of [
      /^record\.load\(\) /,
      /^record\.load\(\) on the record being saved/,
      /^search\.lookupFields\.promise\(\) /,
      /^runtime\.getCurrentScript\(\) runs at module scope/,
      /^file\.load\.promise\(\) throws .* Call file\.load\(\) instead\.$/,
      /^llm\.getRemainingFreeUsage is deprecated/,
      /^The 'ociConfig' option of llm\.generateText\(\) is deprecated/,
      /^record\.load\(\) needs the 'type' option/,
      /^record\?\.load\(\) needs the 'type' option/,
      / on context\.form, not both\.$/,
      / on getForm\( "main", \)\.page, not both\.$/,
      /^search\.lookupFields\(\) inside a loop/,
      /^record\.load\.promise\(\) inside a loop/,
      /so '\{ response, status = 200, \}' is always undefined/,
    ])
      assertReports(found, named);
    assert.equal(found.length, 14, messages(found).join("\n"));
  });

  // Split here and not in a fixture, so that no new file holds a hard-coded password.
  test("noHardcodedAuthPasswords reports a call split over lines", async () => {
    const source = readFileSync(
      new URL("fixtures/r-server.js", import.meta.url),
      "utf8",
    );
    const split = source.replace(/\bauth\.(?=change)/g, "auth\n// split\n.");
    assert.notEqual(split, source);
    const found = await lintProject(
      JSON.stringify({ plugins: rule("noHardcodedAuthPasswords") }),
      { "split.js": split },
    );
    assert.equal(found.filter((d) => d.category === "plugin").length, 2);
  });

  // A second `log`, which the calls cannot see, must not bring them back (#346).
  test("noRefusedModuleScopeCalls leaves a file's own log alone when a function has one too", async () => {
    const own = FIXTURES.filter((f) => f.startsWith("matrix-own-log-"));
    assert.ok(own.length > 0);
    const files = own.map((f) => {
      const text = readFileSync(
        new URL(`fixtures/${f}`, import.meta.url),
        "utf8",
      );
      const inner = text.replace(
        "() => {};\n",
        "() => [].map((log) => log);\n",
      );
      assert.notEqual(inner, text, f);
      return [f, inner];
    });
    const found = await lintProject(
      JSON.stringify({ plugins: rule("noRefusedModuleScopeCalls") }),
      Object.fromEntries(files),
    );
    assert.deepEqual(
      messages(found.filter((d) => d.category === "plugin")),
      [],
    );
  });

  test("noRefusedModuleScopeCalls reports log beside a declaration of NetSuite's global", async () => {
    const refused = `define([], () => { log.debug("a", "b"); return { onRequest() {} }; });`;
    const assigned = "const use = (l) => { log = l; }; use(console);";
    const reported = {
      "declare-const.ts": `declare const log: any;\n${refused}`,
      "declare-function.ts": `declare function log(): void;\n${refused}`,
      "declare-global.ts": `declare global { const log: any; }\nexport {};\n${refused}`,
      "declare-in-callback.ts": `define([], () => { declare const log: any; log.debug("a", "b"); return { onRequest() {} }; });`,
      "declare-namespace.ts": `declare namespace log { const x: 1; }\n${refused}`,
      "declare-var.ts": `declare var log: any;\n${refused}`,
      "es-module.ts": `import * as record from "N/record";
declare const log: any;
log.debug("a", "b");
export const onRequest = () => record;`,
      "file-level-var.js": `var log;\n${refused}`,
    };
    // Each may give `log` another value, or is a variable of the file's own.
    const silent = {
      "declare-var-assigned.ts": `declare var log: any;\n${assigned}\n${refused}`,
      "declare-var-property.ts": `declare var log: any;\nglobalThis.log = console;\n${refused}`,
      "var-and-value.js": `var log;\nif (!log) { var log = console; }\n${refused}`,
      "var-assigned-after.js": `var log;\n${refused}\nlog = console;`,
      "var-assigned-in-function.js": `var log;\n${assigned}\n${refused}`,
      "var-computed-property.js": `var log;\nglobalThis["log"] = console;\n${refused}`,
      "var-destructured.js": `var log;\nconst use = (l) => { ({ log } = l); }; use({});\n${refused}`,
      "var-in-es-module.js": `var log;\nexport {};\n${refused}`,
      "var-in-function.js": `(() => { var log; ${refused} })();`,
      "var-loop.js": `for (var log in {}) {}\n${refused}`,
    };
    const found = await lintProject(
      JSON.stringify({ plugins: rule("noRefusedModuleScopeCalls") }),
      Object.fromEntries(
        Object.entries({ ...reported, ...silent }).map(([name, text]) => [
          name,
          `/**\n * @NApiVersion 2.1\n * @NScriptType Suitelet\n */\n${text}\n`,
        ]),
      ),
    );
    assert.deepEqual(
      found
        .filter((d) => d.category === "plugin")
        .map((d) => d.file)
        .sort(),
      Object.keys(reported),
    );
  });

  // Each once ended the rule with "RuntimeLimitError: reached the maximum number of
  // recursive calls", which Biome reports as an error in the file.
  test("noRefusedModuleScopeCalls reads a long chain or concatenation at module scope", async () => {
    const lines = Array.from({ length: 400 }, (_, i) => `"line ${i}"`);
    const files = Object.fromEntries(
      Object.entries({
        "chain.js": `lib${".then((r) => r)".repeat(160)}`,
        "concatenation.js": lines.join(" +\n"),
      }).map(([name, value]) => [
        name,
        `/**\n * @NApiVersion 2.1\n * @NScriptType Suitelet\n */
define(["./lib", "N/record"], (lib, record) => {
  const value = ${value};
  record.load({ type: "customer", id: 1 });
  return { onRequest: () => value };
});\n`,
      ]),
    );
    const found = await lintProject(
      JSON.stringify({ plugins: rule("noRefusedModuleScopeCalls") }),
      files,
    );
    assert.deepEqual(
      found.filter((d) => d.category === "plugin").map((d) => d.file),
      ["chain.js", "concatenation.js"],
    );
  });

  /** The lines of a fixture that end in the comment `// <mark>`. */
  const marked = (fixture: string, mark: string) =>
    readFileSync(new URL(`fixtures/${fixture}`, import.meta.url), "utf8")
      .split("\n")
      .flatMap((line, i) => (line.endsWith(`// ${mark}`) ? [i + 1] : []));

  test("a module-scope call that may not run is left to the rules in recommended, once", async () => {
    for (const fixture of [
      "noRefusedModuleScopeCalls-may-not-run.js",
      "noRefusedModuleScopeCalls-may-not-run.ts",
      "noRefusedModuleScopeCalls-parameter-cache.js",
      "noRefusedModuleScopeCalls-parameter-cache.ts",
      "noRefusedModuleScopeCalls-with.cjs",
    ]) {
      const [refused, left] = await Promise.all([
        lint(rule("noRefusedModuleScopeCalls"), fixture),
        lint(rule("noModuleScopeApiCalls", "noModuleScopeInit"), fixture),
      ]);
      assert.deepEqual(
        refused.map((d) => d.line),
        marked(fixture, "always runs"),
        fixture,
      );
      assert.deepEqual(
        left.map((d) => d.line),
        marked(fixture, "may not run"),
        fixture,
      );
    }
  });

  test("noWrongScriptTypeModules infers the type of an untagged file alike for an inline and a named factory", async () => {
    const bodies = {
      assigned: "const e = { onRequest: () => c }; e[name] = 1; return e;",
      merged:
        "const e = { onRequest: () => c }; Object.assign(e, extra); return e;",
      readable: "return { onRequest: () => c };",
      spread: "return { ...base, onRequest: () => c };",
    };
    const files = Object.fromEntries(
      Object.entries(bodies).flatMap(([name, body]) => [
        [
          `${name}-inline.js`,
          `define(["N/currentRecord"], function (c) { ${body} });\n`,
        ],
        [
          `${name}-named.js`,
          `define(["N/currentRecord"], factory);\nfunction factory(c) { ${body} }\n`,
        ],
      ]),
    );
    const found = await lintProject(
      JSON.stringify({ plugins: rule("noWrongScriptTypeModules") }),
      files,
    );
    assert.deepEqual(
      found
        .filter((d) => d.category === "plugin")
        .map((d) => d.file)
        .sort(),
      ["readable-inline.js", "readable-named.js"],
    );
  });

  test("noRefusedModuleScopeCalls leaves an async or generator callback, which cannot throw", async () => {
    const callbacks = {
      "arrow.js": "(record) =>",
      "async-arrow.js": "async (record) =>",
      "async-function.js": "async function (record)",
      "function.js": "function (record)",
      "generator.js": "function* (record)",
    };
    const files = Object.fromEntries(
      Object.entries(callbacks).map(([name, head]) => [
        name,
        `define(["N/record"], ${head} { record.load({ id: 1, type: "customer" }); return {}; });\n`,
      ]),
    );
    const reported = async (name: string) =>
      (await lintProject(JSON.stringify({ plugins: rule(name) }), files))
        .filter((d) => d.category === "plugin")
        .map((d) => d.file)
        .sort();
    assert.deepEqual(await reported("noRefusedModuleScopeCalls"), [
      "arrow.js",
      "function.js",
    ]);
    assert.deepEqual(await reported("noModuleScopeApiCalls"), [
      "async-arrow.js",
      "async-function.js",
      "generator.js",
    ]);
  });

  test("a class member or an accessor is a function of its own", async () => {
    for (const [name, fixture] of [
      ["noStackInResponse", "class-members-restlet.js"],
      ["noRestletStringReturn", "class-members-restlet.js"],
      ["noGetRangeAsInputData", "class-members-map-reduce.js"],
      ["noPositionalOptions", "class-members-parameters.js"],
      ["noSensitiveLog", "class-members-parameters.js"],
      ["noLookupInLoop", "class-members-require.js"],
      ["noLookupInLoop", "class-members-umd.js"],
      ["noConflictingClientScriptProps", "class-members-client-script.js"],
      [
        "noConflictingClientScriptProps",
        "class-members-client-script-module.js",
      ],
      ["noInsecureRandom", "class-members-random.js"],
    ] as const)
      assert.deepEqual(
        (await lint(rule(name), fixture)).map((d) => d.line),
        marked(fixture, `reported by ${name}`),
        `${name} ${fixture}`,
      );
  });

  test("a local that reuses the name of a module is not the module", async () => {
    for (const [name, fixture] of [
      ["noInvalidEnumMember", "reused-module-names.js"],
      ["noLookupInLoop", "reused-module-names.js"],
      ["noLookupInLoop", "reused-module-names-import.ts"],
      ["noLookupInLoop", "reused-module-names-require.js"],
      ["noLookupInLoop", "reused-module-names-umd.js"],
      ["noPositionalOptions", "reused-module-names.js"],
      ["noPositionalOptions", "reused-module-names-import.ts"],
      ["noPositionalOptions", "reused-module-names-parameters.ts"],
      ["noSensitiveLog", "reused-module-names.js"],
      ["preferLogDetails", "reused-module-names.js"],
      ["preferLogDetails", "reused-module-names-import.ts"],
    ] as const) {
      const lines = marked(fixture, `reported by ${name}`);
      assert.ok(lines.length > 0, `${name} ${fixture}`);
      assert.deepEqual(
        (await lint(rule(name), fixture)).map((d) => d.line),
        lines,
        `${name} ${fixture}`,
      );
    }
  });

  test("a define parameter is its module until it is given another value (#386)", async () => {
    const fixture = "matrix-reassigned-parameters.js";
    const found = await lint(rule("requireOptions"), fixture);
    assert.deepEqual(
      [...new Set(found.map((d) => d.line))],
      marked(fixture, "reported"),
    );
    // Its log is still taken for a log.
    assert.deepEqual(await lint(rule("noStackInResponse"), fixture), []);

    // A parameter that only shares its name with variables given other values, and a `log`
    // from a `require` that is given another one.
    const locals = "{ let record; record = 1; }\n".repeat(200);
    const project = await lintProject(
      JSON.stringify({
        linter: { rules: { preset: "none" } },
        plugins: rule("noStackInResponse", "requireOptions"),
      }),
      {
        "locals.js": `define(["N/record"], (record) => {
${locals}record.load({ type: "customer" });
});
`,
        "require.js": `/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(["require", "N/log"], (require, log) => {
  require = globalThis.require;
  const post = () => {
    const log = require("N/log");
    try { return 1; } catch (e) { return log.error("x", String(e)); }
  };
  return { post };
});
`,
      },
    );
    assert.deepEqual(messages(project), [
      "record.load() needs the 'id' option.",
    ]);
  });

  // Not a fixture: lintProject() throws when a rule does.
  test("no rule fails on a method or a module named like a member of every object", async () => {
    const members = Object.getOwnPropertyNames(Object.prototype);
    const calls = members.map(
      (name, i) =>
        `x.${name}({}); response.${name}({}); record.${name}({}); record.Type.${name}; record.${name}.a; for (;;) m${i}.load({});`,
    );
    const source = `/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(${JSON.stringify(["N/record", ...members])}, (record, ${members.map((_, i) => `m${i}`)}) => {
  const onRequest = ({ response }) => {
    ${calls.join("\n    ")}
  };
  return { onRequest };
});
`;
    const found = await lintProject(
      JSON.stringify({ plugins: rule(...Object.keys(RULES)) }),
      { "members.js": source },
    );
    assert.deepEqual(messages(matching(found, / errored: /)), []);
  });

  test("noModuleScopeInit warns on the other N/ calls at module scope", async () => {
    const found = await lint(rule("noModuleScopeInit"), "r-module-scope.js");
    assertAll(found, "warning");
    assert.deepEqual(messages(found), [
      "runtime.getCurrentScript() runs at module scope; initialize it lazily from an entry point.",
      "search.create() runs at module scope; initialize it lazily from an entry point.",
      "cache.getCache() runs at module scope; initialize it lazily from an entry point.",
    ]);
  });

  test("requireApiVersion fails the build and says what is wrong with the tag", async () => {
    const missing = await lint(rule("requireApiVersion"), "tags-missing.ts");
    assertReports(missing, /./, "error");
    assertReports(missing, /Missing @NApiVersion 2\.1 tag/);
  });

  test("requireValidApiVersion says NetSuite refuses the tag", async () => {
    assertReports(
      await lint(rule("requireValidApiVersion"), "requireApiVersion-empty.js"),
      /No @NApiVersion value provided, so NetSuite refuses the file/,
    );
    assertReports(
      await lint(
        rule("requireValidApiVersion"),
        "requireApiVersion-invalid.js",
      ),
      /Invalid @NApiVersion value '3\.0'/,
    );
    assertReports(
      await lint(rule("requireValidApiVersion"), "requireApiVersion.js"),
      /NetSuite reads this script as SuiteScript 1\.0/,
    );
  });

  test("noOldApiVersion only warns and points to Oracle's upgrade skill", async () => {
    const out = await lint(rule("noOldApiVersion"), "tags-bad.js");
    assertAll(out, "warning");
    assertReports(out, /@NApiVersion 2\.x/);
    assertReports(out, /netsuite-suitescript-upgrade/);
  });

  test("preferLibraryApiVersion only warns, and leaves an old tag to noOldApiVersion", async () => {
    // warn, not error: an untagged library does not break under a 2.1 entry script
    // (ADR 0013 keeps error for what breaks).
    const untagged = await lint(
      rule("preferLibraryApiVersion"),
      "preferLibraryApiVersion.js",
    );
    assertAll(untagged, "warning");
    assertReports(untagged, /This library has no @NApiVersion tag/, "warning");
    const old = await lint(
      rule("preferLibraryApiVersion", "noOldApiVersion"),
      "noOldApiVersion-library.js",
    );
    assert.equal(old.length, 1);
    assertReports(old, /@NApiVersion 2\.x on a library/, "warning");
  });

  test("noRequestDrivenAccess tells a request-driven file name from a folder, and claims nothing about where a name saves", async () => {
    const out = await lint(
      rule("noRequestDrivenAccess"),
      "noRequestDrivenAccess-file.js",
    );
    const name = matching(
      out,
      /The file's name comes straight from the request/,
    );
    assert.equal(name.length, 2);
    assert.equal(
      matching(out, /The file's folder comes straight from the request/).length,
      2,
    );
    assertNotReports(name, /where the file is saved/);
    assertReports(out, /\.\.\/\.\.\/malicious\.html/);
  });

  test("requireScriptType fails the build and says what is wrong with the tag", async () => {
    const missing = await lint(rule("requireScriptType"), "tags-missing.ts");
    assertReports(missing, /./, "error");
    assertReports(
      missing,
      /Missing @NScriptType tag; the returned entry points imply UserEventScript/,
    );
    assertReports(
      await lint(rule("requireScriptType"), "noUnsupportedScriptType-20.js"),
      /Invalid @NScriptType value 'Bogus'/,
    );
  });

  test("noUnsupportedScriptType says NetSuite refuses the file", async () => {
    assertReports(
      await lint(rule("noUnsupportedScriptType"), "requireScriptType-empty.js"),
      /No @NScriptType value provided, so NetSuite refuses the file/,
    );
    assertReports(
      await lint(
        rule("noUnsupportedScriptType"),
        "requireScriptType-invalid.js",
      ),
      /NetSuite does not accept @NScriptType 'SuiteletScript'/,
    );
    assertReports(
      await lint(
        rule("noUnsupportedScriptType"),
        "requireScriptType-unsupported.js",
      ),
      /NetSuite does not accept @NScriptType 'EmailCapturePlugin'/,
    );
    assertReports(
      await lint(
        rule("noUnsupportedScriptType"),
        "noUnsupportedScriptType-bank-parser.js",
      ),
      /NetSuite does not accept @NScriptType 'BankStatementParserPlugin'/,
    );
    assertReports(
      await lint(
        rule("noUnsupportedScriptType"),
        "noUnsupportedScriptType-platform-extension.js",
      ),
      /NetSuite does not accept @NScriptType 'PlatformExtensionPlugin'/,
    );
    assertReports(
      await lint(
        rule("noUnsupportedScriptType"),
        "noUnsupportedScriptType-bank-connectivity.js",
      ),
      /NetSuite does not accept @NScriptType 'BankConnectivityPlugin'/,
    );
  });

  test("requireScriptType reports a second @NScriptType in a block, since SDF reads only the first", async () => {
    const differ = await lint(
      rule("requireScriptType"),
      "requireScriptType-second-tag.js",
    );
    assertReports(
      differ,
      /This JSDoc block has 2 @NScriptType tags; SDF uses the first one \('value'\)/,
      "error",
    );
    const same = await lint(
      rule("requireScriptType"),
      "requireScriptType-same-tag.js",
    );
    assertReports(
      same,
      /This JSDoc block has 2 @NScriptType tags; SDF uses the first one \('Suitelet'\)/,
      "warning",
    );
    assertAll(same, "warning");
  });

  test("noDeprecatedMember fails the build only on the verified failure, requestSuitelet's external", async () => {
    const out = await lint(rule("noDeprecatedMember"), "noDeprecatedMember.js");
    const errors = messages(out, "error");
    assert.equal(errors.length, 2);
    for (const message of errors) assert.match(message, /'external'/);
    assert.equal(messages(out, "warning").length, 7);
  });

  test("requireArrayOption fails the build", async () => {
    assertReports(
      await lint(rule("requireArrayOption"), "requireArrayOption.js"),
      /email\.send\(\) throws unless 'cc' is an array/,
      "error",
    );
  });

  test("the opt-in security rules fail the build for Critical and High pitfalls and only warn for the rest", async () => {
    assertReports(
      await lint(rule("noRequestDrivenAccess"), "noRequestDrivenAccess.js"),
      /comes straight from the request/,
      "error",
    );
    assertReports(
      await lint(rule("noInsecureRandom"), "noInsecureRandom.js"),
      /N\/crypto\/random/,
      "error",
    );
    const csp = await lint(rule("noUnsafeCsp"), "noUnsafeCsp.js");
    assertReports(csp, /'unsafe-inline'/);
    assertAll(csp, "warning");
    // The test claims only that it does not fail the build.
    assertNone(
      await lint(rule("noPublicSavedSearch"), "noPublicSavedSearch.js"),
      "error",
    );
  });

  test("noUnavailableServerGlobals points each missing server global to its N/ replacement", async () => {
    const out = await lint(
      rule("noUnavailableServerGlobals"),
      "noUnavailableServerGlobals-server.js",
    );
    assertReports(
      out,
      /'btoa' does not exist in server scripts; use N\/encode/,
    );
    assertReports(
      out,
      /'DOMParser' does not exist in server scripts; use N\/xml/,
    );
    assertReports(
      out,
      /'setTimeout' does not exist in server scripts; use N\/task/,
    );
    assertReports(out, /'structuredClone' does not exist in server scripts\./);
    assertNotReports(out, /'globalThis'/);
  });

  test("noUnavailableServerGlobals fails the build on console in a server script, pointing to N/log", async () => {
    const out = await lint(
      rule("noUnavailableServerGlobals"),
      "noUnavailableServerGlobals-console.js",
    );
    assertAll(out, "error");
    assertReports(
      out,
      /'console' does not exist in server scripts; use N\/log instead/,
    );
  });

  test("noUnavailableServerGlobals reports every name the probe found missing, and none it found", async () => {
    const recorded: { missing: string[] } = JSON.parse(
      readFileSync(
        new URL(
          "../verification/probes/server-globals-browser-node.expect.json",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    const out = await lint(
      rule("noUnavailableServerGlobals"),
      "noUnavailableServerGlobals-all.js",
    );
    assert.deepEqual(
      messages(out)
        .map((message) => message.split("'")[1])
        .sort(),
      recorded.missing.sort(),
    );
  });

  test("a missing global gets one finding in the configs, N/crypto's members included", async () => {
    // Biome's noUndeclaredVariables takes every one of the names for a known global.
    const all = await lint([], "noUnavailableServerGlobals-all.js", {
      extend: ["recommended"],
      pluginsOnly: false,
    });
    assert.equal(all.length, 123);
    const crypto = await lint(
      rule("noUnavailableServerGlobals", "noMissingModules"),
      "noUnavailableServerGlobals-crypto.js",
    );
    assert.deepEqual(
      crypto.map((d) => [d.line, /N\/crypto is not loaded/.test(d.message)]),
      [
        [8, true],
        [10, false],
        [11, false],
        [12, false],
        [13, false],
        [14, false],
      ],
    );
  });

  test("noUnavailableServerGlobals reports a use its check does not cover, once per line", async () => {
    const out = await lint(
      rule("noUnavailableServerGlobals"),
      "noUnavailableServerGlobals-unchecked.js",
    );
    assert.deepEqual(
      out.map((d) => d.line),
      [11, 12, 13, 14, 15, 16, 18, 19, 20, 21, 22, 23, 24, 25, 27, 29, 31],
    );
  });

  test("noUnavailableServerGlobals reports the code a server reaches, once per line", async () => {
    const out = await lint(
      rule("noUnavailableServerGlobals"),
      "noUnavailableServerGlobals-reached.js",
    );
    assert.deepEqual(
      out.map((d) => d.line),
      [9, 10, 11, 12, 13, 15, 16, 18, 20, 21, 22, 23, 24, 25, 28, 29, 30, 36],
    );
  });

  test("code a server never reaches still gets noMissingModules' one finding for N/crypto", async () => {
    const out = await lint(
      rule("noUnavailableServerGlobals", "noMissingModules"),
      "noUnavailableServerGlobals-crypto-unreached.js",
    );
    assert.deepEqual(
      out.map((d) => [d.line, d.message]),
      [[9, "'crypto' is used but N/crypto is not loaded."]],
    );
  });

  test("noSuiteQLLimit reports a LIMIT that is part of the query (#423), and says to put a UNION in a subquery first (#403)", async () => {
    const message =
      "SuiteQL has no LIMIT, so this query fails to parse: use FETCH FIRST n ROWS ONLY or ROWNUM <= n. Put a UNION, INTERSECT or MINUS in a subquery first, or its rows are not all limited.";
    const found = await lint(rule("noSuiteQLLimit"), "noSuiteQLLimit.js");
    assert.deepEqual(
      found.map((d) => [d.line, d.severity, d.message]),
      [10, 11, 13, 14, 42, 43, 44, 45, 47, 48, 50, 51, 52, 53].map((line) => [
        line,
        "error",
        message,
      ]),
    );
  });

  test("noSuiteQLOffset reports an OFFSET that NetSuite ignores, and only that (#400)", async () => {
    const message =
      "SuiteQL ignores OFFSET without an error, so no row is skipped: page with runSuiteQLPaged and no OFFSET, or with ROWNUM in a subquery.";
    const found = await lint(rule("noSuiteQLOffset"), "noSuiteQLOffset.js");
    assert.deepEqual(
      found.map((d) => [d.line, d.severity, d.message]),
      [
        19, 20, 21, 22, 23, 24, 25, 26, 27, 30, 31, 34, 35, 36, 39, 79, 82, 85,
      ].map((line) => [line, "error", message]),
    );
  });

  test("noSuiteQLOffset leaves the project's own functions and classes alone, not the module's (#400)", async () => {
    const found = await lint(rule("noSuiteQLOffset"), "noSuiteQLOffset-own.js");
    assert.deepEqual(
      found.map((d) => d.line),
      [38, 39, 40, 47],
    );
  });

  test("noSuiteQLFetchAfterUnion reports a FETCH that NetSuite ignores, and only that (#404)", async () => {
    const message =
      "A FETCH directly after a UNION, INTERSECT or MINUS does not limit the rows in SuiteQL, and often gives no error: put the set in a subquery, and the ORDER BY and the FETCH outside it.";
    const found = await lint(
      rule("noSuiteQLFetchAfterUnion"),
      "noSuiteQLFetchAfterUnion.js",
    );
    assert.deepEqual(
      found.map((d) => [d.line, d.severity, d.message]),
      [
        14, 15, 16, 17, 18, 19, 20, 22, 29, 33, 34, 35, 39, 40, 41, 45, 51, 52,
        53, 54, 55, 56, 57, 59, 60, 62, 63,
      ].map((line) => [line, "error", message]),
    );
  });

  test("noInvalidEnumMember leaves query.Type and i18n.Currency alone, and checks the other enums", async () => {
    const reported = async (fixture: string) =>
      messages(
        await lint(rule("noInvalidEnumMember"), fixture),
        "warning",
      ).sort();
    assert.deepEqual(await reported("r-enum-entries.js"), [
      "NOT_A_REAL_MEMBER is not a member of error.Type.",
      "NOT_A_REAL_MEMBER is not a member of i18n.Country.",
      "NOT_A_REAL_MEMBER is not a member of query.SortLocale.",
      "NOT_A_REAL_MEMBER is not a member of runtime.ContextType.",
    ]);
    assert.deepEqual(await reported("r-enum-entries-import.js"), [
      "NOT_A_REAL_MEMBER is not a member of query.SortLocale.",
    ]);
    assert.ok(
      (await reported("r-typings.js")).includes(
        "CUSTOMR is not a member of record.Type.",
      ),
    );
  });

  test("requireServerWidgetOptions fails the build on the options verified as required (C-003)", async () => {
    const found = messages(
      await lint(rule("requireServerWidgetOptions"), "r-server.js"),
      "error",
    );
    assert.ok(found.includes("addButton() needs the 'id' option."));
    assert.ok(
      found.includes(
        "addSecretKeyField() needs the 'restrictToScriptIds' option.",
      ),
    );
  });

  test("noInsecureCookie fails the build on a literal cookie without its security attributes (#39)", async () => {
    const found = messages(
      await lint(rule("noInsecureCookie"), "r-server.js"),
      "error",
    );
    assert.ok(
      found.includes(
        "Set-Cookie needs the HttpOnly, Secure and SameSite attributes.",
      ),
    );
  });

  test("the recommended preset warns on a server Date rendered in the server's time zone", async () => {
    const out = await lint(
      ["biome-plugin-suitescript/presets/recommended"],
      "noServerLocaleDateString.js",
    );
    assert.equal(matching(out, /uses the server's time zone/).length, 5);
  });

  test("search.createColumn with a field id is one warning in recommended", async () => {
    const found = await lint(
      ["biome-plugin-suitescript/presets/recommended"],
      "noPositionalCreateColumn.js",
    );
    const columns = matching(
      found,
      /Pass search\.createColumn\(\) an options object/,
    );
    assert.equal(columns.length, 4);
    assertAll(columns, "warning");
    assertNotReports(found, /takes an options object, not positional/);
  });

  test("a 2.0 or 2.x library is told that the entry script, not its tag, picks the engine", async () => {
    const old = await lint(
      rule("noOldApiVersion"),
      "noOldApiVersion-library.js",
    );
    assertAll(old, "warning");
    assert.deepEqual(messages(old), [
      "@NApiVersion 2.x on a library does not choose its engine: the entry script that loads it does, and this module's code fails under any 2.0 entry script, which NetSuite removes in 2028.2. Tag it 2.1.",
    ]);
    const modern = await lint(
      rule("noModernSyntaxInSuiteScript20"),
      "noOldApiVersion-library.js",
    );
    assertAll(modern, "error");
    assert.deepEqual(messages(modern), [
      "This library is tagged @NApiVersion 2.x but has SuiteScript 2.1 syntax in 1 place, on line 7: an arrow function. A library's tag does not choose its engine, the entry script that loads it does, and this code fails under any 2.0 entry script. Tag it 2.1.",
    ]);
  });

  test("a 2.0 or 2.x library gets one report for its 2.1 syntax, on the tag, naming each kind and the first line (#294)", async () => {
    const out = await lint(
      rule("noModernSyntaxInSuiteScript20"),
      "noModernSyntaxInSuiteScript20-library.js",
    );
    assert.deepEqual(
      out.map((d) => [d.line, d.column, d.severity, d.message]),
      [
        [
          4,
          2,
          "error",
          "This library is tagged @NApiVersion 2.x but has SuiteScript 2.1 syntax in 7 places, the first on line 7: a let declaration (2), an arrow function (2), a template literal (1), the ?? operator (1), a shorthand property (1). A library's tag does not choose its engine, the entry script that loads it does, and this code fails under any 2.0 entry script. Tag it 2.1.",
        ],
      ],
    );
  });

  test("a script with an implied type keeps one report for each 2.1 construct", async () => {
    const out = await lint(
      rule("noModernSyntaxInSuiteScript20"),
      "noModernSyntaxInSuiteScript20-implied.js",
    );
    assert.deepEqual(
      out.map((d) => d.line),
      [7, 8],
    );
    assertReports(out, /^A let declaration is .* but this file is tagged/);
  });

  test("one ignore comment above the tag's block accepts a library's 2.1 syntax", async () => {
    const config = JSON.stringify({
      linter: { rules: { preset: "none" } },
      plugins: rule("noModernSyntaxInSuiteScript20", "noOldApiVersion"),
    });
    const ignore = "// biome-ignore lint/plugin: vendored";
    // Line endings too: the count of lines must not depend on them.
    const body = (comment: string, eol = "\n") =>
      [
        "define([], () => {",
        ...(comment ? [`  ${comment}`] : []),
        "  /**",
        "   * @NApiVersion 2.x",
        "   */",
        "  const f = () => 1;",
        "  return { f };",
        "});",
        "",
      ].join(eol);
    const header = [
      ignore,
      "/**",
      " * @NApiVersion 2.0",
      " */",
      "define([], () => {",
      "  let a = 1;",
      "  return { a };",
      "});",
      "",
    ].join("\n");
    const out = await lintProject(config, {
      "body.js": body(ignore),
      "crlf.js": body("", "\r\n").replace("() => {", "function () {"),
      "end-of-file.js": `define([], () => 1);\n${ignore}\n/** @NApiVersion 2.x */\n`,
      "header.js": header,
      "reported.js": body(""),
      "trailing.js": `${ignore}\nvar a = 1; /** @NApiVersion 2.x */\nlet b = a;\n`,
    });
    // Nothing in the ignored files, an unused ignore comment included.
    assert.deepEqual(
      out.map((d) => [d.file, d.line, d.category]),
      [
        ["crlf.js", 2, "plugin"],
        ["crlf.js", 2, "plugin"],
        ["reported.js", 2, "plugin"],
        ["reported.js", 2, "plugin"],
      ],
    );
    assertReports(out, /in 3 places, the first on line 1: an arrow function/);
    assertReports(out, /in 2 places, the first on line 5: an arrow function/);
  });

  test("a 2.0 entry script keeps the messages about its own tag", async () => {
    assertReports(
      await lint(rule("noOldApiVersion"), "noOldApiVersion.js"),
      /@NApiVersion 2\.0 is removed in NetSuite 2028\.2/,
    );
    assertReports(
      await lint(
        rule("noSuiteScript20SyntaxError"),
        "noModernSyntaxInSuiteScript20.js",
      ),
      /this script is tagged @NApiVersion 2\.x: NetSuite cannot parse it, so it refuses the script record/,
    );
    assertReports(
      await lint(
        rule("noModernSyntaxInSuiteScript20"),
        "noSuiteScript20SyntaxError-runs.js",
      ),
      /this file is tagged @NApiVersion 2\.0, so it fails under SuiteScript 2\.0/,
    );
  });

  test("noSuiteScript20SyntaxError claims a run-time failure only for a 2.0 server script", async () => {
    assertReports(
      await lint(
        rule("noSuiteScript20SyntaxError"),
        "noSuiteScript20SyntaxError-more.js",
      ),
      /refuses the script record, and a record already on it fails at run time under SuiteScript 2\.0\./,
    );
    const twoX = await lint(
      rule("noSuiteScript20SyntaxError"),
      "noModernSyntaxInSuiteScript20.js",
    );
    assertReports(
      twoX,
      /tagged @NApiVersion 2\.x: NetSuite cannot parse it, so it refuses the script record\. Change the tag to 2\.1\./,
    );
    assertNotReports(twoX, /fails at run time/);
    const client = await lint(
      rule("noSuiteScript20SyntaxError"),
      "noSuiteScript20SyntaxError-client.js",
    );
    assertAll(client, "error");
    assert.deepEqual(messages(client), [
      "An arrow function is SuiteScript 2.1 syntax, but this script is tagged @NApiVersion 2.0: NetSuite cannot parse it, so it refuses the script record. Change the tag to 2.1.",
    ]);
  });

  test("requireApiVersion reports a second @NApiVersion in a block, since SDF reads only the first", async () => {
    const differ = await lint(
      rule("requireApiVersion"),
      "requireApiVersion-second-tag.js",
    );
    assertReports(
      differ,
      /This JSDoc block has 2 @NApiVersion tags; SDF and NetSuite use the first one \('2\.0'\)/,
      "error",
    );
    const same = await lint(
      rule("requireApiVersion"),
      "requireApiVersion-same-tag.js",
    );
    assertReports(
      same,
      /This JSDoc block has 2 @NApiVersion tags; SDF and NetSuite use the first one \('2\.1'\)/,
      "warning",
    );
    assertAll(same, "warning");
  });

  test("noStringCryptoKey tells a built key from a literal one", async () => {
    const built = await lint(
      rule("noStringCryptoKey"),
      "noStringCryptoKey-built.js",
    );
    assert.equal(matching(built, /not a string built with/).length, 6);
    assertNotReports(built, /a key in the source is no secret/);
    const literal = await lint(
      rule("noStringCryptoKey"),
      "noStringCryptoKey.js",
    );
    assertNotReports(literal, /not a string built with/);
  });
});
