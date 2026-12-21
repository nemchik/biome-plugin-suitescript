import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CASES } from "../scripts/rule-sources.ts";
import { SERVER_PROMISE_MEMBERS } from "../src/lib/server-promise-members.ts";
import {
  assertNotReports,
  assertReports,
  lint,
  matching,
  messages,
  rule,
} from "./helpers.ts";

for (const [name, fixture, expected] of CASES) {
  test(`${name} reports ${expected} in ${fixture}`, () => {
    assert.equal(lint(rule(name), fixture).length, expected);
  });
}

const NATIVE = "native.js";
/** The categories Biome reports on native.js with a preset and no plugin. */
const native = (preset: string) =>
  lint([], NATIVE, { extend: [preset], pluginsOnly: false }).map(
    (d) => d.category,
  );

test("the minimal config turns Biome's own rules off, so it reports only unrunnable files (ADR 0016)", () => {
  assert.deepEqual(
    native("minimal").filter((c) => c.startsWith("lint/")),
    [],
  );
});

test("the recommended config adds the Oracle-backed native rules", () => {
  const found = native("recommended");
  assert.ok(found.includes("lint/security/noGlobalEval"));
  assert.ok(found.includes("lint/nursery/noImpliedEval"));
  assert.ok(found.includes("lint/suspicious/noAlert"));
  assert.ok(!found.some((c) => c.endsWith("/noVar")));
});

test("the all config adds the modernizing rules", () => {
  const found = native("all");
  assert.ok(found.includes("lint/suspicious/noVar"));
  assert.ok(found.includes("lint/nursery/noImpliedEval"));
  assert.ok(found.includes("lint/suspicious/noAlert"));
});

test("the recommended preset reports a stack returned from a tagged RESTlet", () => {
  const out = lint(
    ["biome-plugin-suitescript/presets/recommended"],
    "noStackInResponse.js",
  );
  assert.equal(
    matching(out, /Do not send a stack trace to the client/).length,
    3,
  );
});

test("noStackInResponse says a caught error written as a string carries its stack", () => {
  const out = lint(rule("noStackInResponse"), "noStackInResponse-suitelet.js");
  assert.equal(
    matching(
      out,
      /A NetSuite error turned into a string is its JSON, stack included/,
    ).length,
    3,
  );
});

test("noServerPromiseUnsupported reports only a .promise the server does not have", () => {
  const out = lint(
    rule("noServerPromiseUnsupported"),
    "noServerPromiseUnsupported.js",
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

test("noServerPromiseUnsupported's list matches the server-promise-members probe's expected output", () => {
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

test("noSubrecordCommit names the standard-mode record whose subrecord lacks the method", () => {
  const out = lint(rule("noSubrecordCommit"), "noSubrecordCommit.js");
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

test("noMissingModules no longer asks for N/log", () => {
  assert.equal(lint(rule("noMissingModules"), "r-log.js").length, 0);
});

test("Oracle runtime-failure rules fail the build", () => {
  const error = lint(rule("noSuiteQLTypeInSearch"), "r-server.js");
  assert.notDeepEqual(messages(error, "error"), []);
});

test("noWeakHash fails the build on the calls verified to reject MD5 and SHA-1, and a SHA-1 certificate signer", () => {
  const found = lint(rule("noWeakHash"), "noWeakHash.js");
  assert.deepEqual(messages(found, "warning"), []);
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

test("noServerLocaleDateString warns that the server's time zone is used, not the user's", () => {
  const found = lint(
    rule("noServerLocaleDateString"),
    "noServerLocaleDateString.js",
  );
  assert.equal(found.length, 5);
  assert.equal(
    found[0]?.message,
    "toLocaleDateString() in a server script uses the server's time zone, not the user's time zone preference; use N/format's format.format() or pass an explicit timeZone option.",
  );
  assert.deepEqual(messages(found, "error"), []);
});

test("noGlobalShadowing warns that the binding hides the global, without claiming a failure", () => {
  const out = lint(rule("noGlobalShadowing"), "r-amd.js");
  assertReports(out, /'log' hides the global log/);
  assert.deepEqual(messages(out, "error"), []);
});

test("noModuleScopeApiCalls fails the build on governed calls and leaves the ones verified to work", () => {
  const found = lint(rule("noModuleScopeApiCalls"), "r-module-scope.js");
  assert.deepEqual(messages(found, "warning"), []);
  assert.ok(
    messages(found).includes(
      "record.load() costs governance units, which a script does not have at module scope; call it from an entry point.",
    ),
  );
  assertReports(found, /^getRange\(\) on an N\/search object costs/);
  assertNotReports(found, /getCurrentScript|createColumn/);
});

test("preferEntryPointInit warns on the other N/ calls at module scope", () => {
  assert.deepEqual(
    messages(
      lint(rule("preferEntryPointInit"), "r-module-scope.js"),
      "warning",
    ),
    [
      "runtime.getCurrentScript() runs at module scope; initialize it lazily from an entry point.",
      "search.createColumn() runs at module scope; initialize it lazily from an entry point.",
      "search.create() runs at module scope; initialize it lazily from an entry point.",
      "cache.getCache() runs at module scope; initialize it lazily from an entry point.",
    ],
  );
});

test("requireApiVersion fails the build and says what is wrong with the tag", () => {
  const missing = lint(rule("requireApiVersion"), "tags-missing.ts");
  assert.notDeepEqual(messages(missing, "error"), []);
  assertReports(missing, /Missing @NApiVersion 2\.1 tag/);
});

test("requireValidApiVersion says NetSuite refuses the tag", () => {
  assertReports(
    lint(rule("requireValidApiVersion"), "requireApiVersion-empty.js"),
    /No @NApiVersion value provided, so NetSuite refuses the file/,
  );
  assertReports(
    lint(rule("requireValidApiVersion"), "requireApiVersion-invalid.js"),
    /Invalid @NApiVersion value '3\.0'/,
  );
  assertReports(
    lint(rule("requireValidApiVersion"), "requireApiVersion.js"),
    /NetSuite reads this script as SuiteScript 1\.0/,
  );
});

test("noOldApiVersion only warns and points to Oracle's upgrade skill", () => {
  const out = lint(rule("noOldApiVersion"), "tags-bad.js");
  assert.deepEqual(messages(out, "error"), []);
  assertReports(out, /@NApiVersion 2\.x/);
  assertReports(out, /netsuite-suitescript-upgrade/);
});

test("requireApiVersion21 warns on any file not tagged @NApiVersion 2.1", () => {
  // warn, not error: an untagged or 2.0-tagged custom module does not break under
  // a 2.1 entry script (ADR 0013 keeps error for what breaks).
  const untagged = lint(rule("requireApiVersion21"), "requireApiVersion21.js");
  assert.deepEqual(messages(untagged, "error"), []);
  assertReports(untagged, /Missing @NApiVersion 2\.1 tag/, "warning");
  const old = lint(rule("requireApiVersion21"), "tags-bad.js");
  assert.deepEqual(messages(old, "error"), []);
  assertReports(old, /@NApiVersion 2\.x is not 2\.1/, "warning");
});

test("noRequestDrivenAccess tells a request-driven file name from a folder, and claims nothing about where a name saves", () => {
  const out = lint(
    rule("noRequestDrivenAccess"),
    "noRequestDrivenAccess-file.js",
  );
  const name = matching(out, /The file's name comes straight from the request/);
  assert.equal(name.length, 2);
  assert.equal(
    matching(out, /The file's folder comes straight from the request/).length,
    2,
  );
  assertNotReports(name, /where the file is saved/);
  assertReports(out, /\.\.\/\.\.\/malicious\.html/);
});

test("requireScriptType fails the build and says what is wrong with the tag", () => {
  const missing = lint(rule("requireScriptType"), "tags-missing.ts");
  assert.notDeepEqual(messages(missing, "error"), []);
  assertReports(
    missing,
    /Missing @NScriptType tag; the returned entry points imply UserEventScript/,
  );
  assertReports(
    lint(rule("requireScriptType"), "noUnsupportedScriptType-20.js"),
    /Invalid @NScriptType value 'Bogus'/,
  );
});

test("noUnsupportedScriptType says NetSuite refuses the file", () => {
  assertReports(
    lint(rule("noUnsupportedScriptType"), "requireScriptType-empty.js"),
    /No @NScriptType value provided, so NetSuite refuses the file/,
  );
  assertReports(
    lint(rule("noUnsupportedScriptType"), "requireScriptType-invalid.js"),
    /NetSuite does not accept @NScriptType 'SuiteletScript'/,
  );
  assertReports(
    lint(rule("noUnsupportedScriptType"), "requireScriptType-unsupported.js"),
    /NetSuite does not accept @NScriptType 'EmailCapturePlugin'/,
  );
  assertReports(
    lint(
      rule("noUnsupportedScriptType"),
      "noUnsupportedScriptType-bank-parser.js",
    ),
    /NetSuite does not accept @NScriptType 'BankStatementParserPlugin'/,
  );
  assertReports(
    lint(
      rule("noUnsupportedScriptType"),
      "noUnsupportedScriptType-platform-extension.js",
    ),
    /NetSuite does not accept @NScriptType 'PlatformExtensionPlugin'/,
  );
  assertReports(
    lint(
      rule("noUnsupportedScriptType"),
      "noUnsupportedScriptType-bank-connectivity.js",
    ),
    /NetSuite does not accept @NScriptType 'BankConnectivityPlugin'/,
  );
});

test("requireScriptType reports a second @NScriptType in a block, since SDF reads only the first", () => {
  const differ = lint(
    rule("requireScriptType"),
    "requireScriptType-second-tag.js",
  );
  assertReports(
    differ,
    /This JSDoc block has 2 @NScriptType tags; SDF uses the first one \('value'\)/,
    "error",
  );
  const same = lint(rule("requireScriptType"), "requireScriptType-same-tag.js");
  assertReports(
    same,
    /This JSDoc block has 2 @NScriptType tags; SDF uses the first one \('Suitelet'\)/,
    "warning",
  );
  assert.deepEqual(messages(same, "error"), []);
});

test("noDeprecatedMember fails the build only on the verified failure, requestSuitelet's external", () => {
  const out = lint(rule("noDeprecatedMember"), "noDeprecatedMember.js");
  const errors = messages(out, "error");
  assert.equal(errors.length, 2);
  for (const message of errors) assert.match(message, /'external'/);
  assert.equal(messages(out, "warning").length, 7);
});

test("requireArrayOption fails the build", () => {
  assertReports(
    lint(rule("requireArrayOption"), "requireArrayOption.js"),
    /email\.send\(\) throws unless 'cc' is an array/,
    "error",
  );
});

test("the opt-in security rules fail the build for Critical and High pitfalls and only warn for the rest", () => {
  assertReports(
    lint(rule("noRequestDrivenAccess"), "noRequestDrivenAccess.js"),
    /comes straight from the request/,
    "error",
  );
  assertReports(
    lint(rule("noInsecureRandom"), "noInsecureRandom.js"),
    /N\/crypto\/random/,
    "error",
  );
  const csp = lint(rule("noUnsafeCsp"), "noUnsafeCsp.js");
  assertReports(csp, /'unsafe-inline'/);
  assert.deepEqual(messages(csp, "error"), []);
  assert.deepEqual(
    messages(
      lint(rule("noPublicSavedSearch"), "noPublicSavedSearch.js"),
      "error",
    ),
    [],
  );
});

test("noBrowserGlobals points each missing server global to its N/ replacement", () => {
  const out = lint(rule("noBrowserGlobals"), "noBrowserGlobals-server.js");
  assertReports(out, /'btoa' does not exist in server scripts; use N\/encode/);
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

test("noServerConsole fails the build: console is not defined in a server script", () => {
  const out = lint(rule("noServerConsole"), "noServerConsole.js");
  assert.notDeepEqual(messages(out, "error"), []);
  assertReports(
    out,
    /console is not defined in server scripts, so console\.log\(\) throws; use log\.debug\(\) instead/,
  );
});

test("requireServerWidgetOptions fails the build on the options verified as required (C-003)", () => {
  const found = messages(
    lint(rule("requireServerWidgetOptions"), "r-server.js"),
    "error",
  );
  assert.ok(found.includes("addButton() needs the 'id' option."));
  assert.ok(
    found.includes(
      "addSecretKeyField() needs the 'restrictToScriptIds' option.",
    ),
  );
});

test("noInsecureCookie fails the build on a literal cookie without its security attributes (#39)", () => {
  const found = messages(
    lint(rule("noInsecureCookie"), "r-server.js"),
    "error",
  );
  assert.ok(
    found.includes(
      "Set-Cookie needs the HttpOnly, Secure and SameSite attributes.",
    ),
  );
});

test("the recommended preset warns on a server Date rendered in the server's time zone", () => {
  const out = lint(
    ["biome-plugin-suitescript/presets/recommended"],
    "noServerLocaleDateString.js",
  );
  assert.equal(matching(out, /uses the server's time zone/).length, 5);
});

test("search.createColumn with a field id is a warning in all, not in recommended", () => {
  const all = lint(
    ["biome-plugin-suitescript/presets/all"],
    "preferCreateColumnOptions.js",
  );
  assert.equal(
    matching(all, /Pass search\.createColumn\(\) an options object/).length,
    4,
  );
  assertNotReports(all, /takes an options object, not positional/);
  const recommended = lint(
    ["biome-plugin-suitescript/presets/recommended"],
    "preferCreateColumnOptions.js",
  );
  assertNotReports(recommended, /search\.createColumn/);
});

test("a 2.0 or 2.x library is told that the entry script, not its tag, picks the engine", () => {
  const old = messages(
    lint(rule("noOldApiVersion"), "noOldApiVersion-library.js"),
    "warning",
  );
  assert.deepEqual(old, [
    "@NApiVersion 2.x on a library does not choose its engine: the entry script that loads it does, and this module's code fails under any 2.0 entry script, which NetSuite removes in 2028.2. Tag it 2.1.",
  ]);
  const modern = lint(
    rule("noModernSyntaxInSuiteScript20"),
    "noOldApiVersion-library.js",
  );
  assert.deepEqual(messages(modern, "warning"), []);
  assert.deepEqual(messages(modern), [
    "An arrow function is SuiteScript 2.1 syntax, but this library is tagged @NApiVersion 2.x: a library's tag does not choose its engine, the entry script that loads it does, and this code fails under any 2.0 entry script. Tag it 2.1.",
  ]);
});

test("a 2.0 entry script keeps the messages about its own tag", () => {
  assertReports(
    lint(rule("noOldApiVersion"), "noOldApiVersion.js"),
    /@NApiVersion 2\.0 is removed in NetSuite 2028\.2/,
  );
  assertReports(
    lint(
      rule("noSuiteScript20SyntaxError"),
      "noModernSyntaxInSuiteScript20.js",
    ),
    /this script is tagged @NApiVersion 2\.x: NetSuite cannot parse it, so it refuses the script record/,
  );
  assertReports(
    lint(
      rule("noModernSyntaxInSuiteScript20"),
      "noSuiteScript20SyntaxError-runs.js",
    ),
    /this file is tagged @NApiVersion 2\.0, so it fails under SuiteScript 2\.0/,
  );
});

test("noSuiteScript20SyntaxError claims a run-time failure only for a 2.0 server script", () => {
  assertReports(
    lint(
      rule("noSuiteScript20SyntaxError"),
      "noSuiteScript20SyntaxError-more.js",
    ),
    /refuses the script record, and a record already on it fails at run time under SuiteScript 2\.0\./,
  );
  const twoX = lint(
    rule("noSuiteScript20SyntaxError"),
    "noModernSyntaxInSuiteScript20.js",
  );
  assertReports(
    twoX,
    /tagged @NApiVersion 2\.x: NetSuite cannot parse it, so it refuses the script record\. Change the tag to 2\.1\./,
  );
  assertNotReports(twoX, /fails at run time/);
  const client = lint(
    rule("noSuiteScript20SyntaxError"),
    "noSuiteScript20SyntaxError-client.js",
  );
  assert.deepEqual(messages(client, "warning"), []);
  assert.deepEqual(messages(client), [
    "An arrow function is SuiteScript 2.1 syntax, but this script is tagged @NApiVersion 2.0: NetSuite cannot parse it, so it refuses the script record. Change the tag to 2.1.",
  ]);
});

test("requireApiVersion reports a second @NApiVersion in a block, since SDF reads only the first", () => {
  const differ = lint(
    rule("requireApiVersion"),
    "requireApiVersion-second-tag.js",
  );
  assertReports(
    differ,
    /This JSDoc block has 2 @NApiVersion tags; SDF and NetSuite use the first one \('2\.0'\)/,
    "error",
  );
  const same = lint(rule("requireApiVersion"), "requireApiVersion-same-tag.js");
  assertReports(
    same,
    /This JSDoc block has 2 @NApiVersion tags; SDF and NetSuite use the first one \('2\.1'\)/,
    "warning",
  );
  assert.deepEqual(messages(same, "error"), []);
});

test("noStringCryptoKey tells a built key from a literal one", () => {
  const built = lint(rule("noStringCryptoKey"), "noStringCryptoKey-built.js");
  assert.equal(matching(built, /not a string built with/).length, 6);
  assertNotReports(built, /a key in the source is no secret/);
  const literal = lint(rule("noStringCryptoKey"), "noStringCryptoKey.js");
  assertNotReports(literal, /not a string built with/);
});
