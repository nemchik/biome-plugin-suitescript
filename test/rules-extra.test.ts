import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CASES } from "../scripts/rule-sources.ts";
import { SERVER_PROMISE_MEMBERS } from "../src/lib/server-promise-members.ts";
import { count, lint, rule } from "./helpers.ts";

for (const [name, fixture, expected] of CASES) {
  test(`${name} reports ${expected} in ${fixture}`, () => {
    assert.equal(count(lint(rule(name), fixture)), expected);
  });
}

const NATIVE = "native.js";

test("the minimal config turns Biome's own rules off, so it reports only unrunnable files (ADR 0016)", () => {
  const out = lint([], NATIVE, ["minimal"], false);
  assert.doesNotMatch(out, /lint\//);
});

test("the recommended config adds the Oracle-backed native rules", () => {
  const out = lint([], NATIVE, ["recommended"], false);
  assert.match(out, /lint\/security\/noGlobalEval/);
  assert.match(out, /lint\/nursery\/noImpliedEval/);
  assert.match(out, /lint\/suspicious\/noAlert/);
  assert.doesNotMatch(out, /noVar/);
});

test("the all config adds the modernizing rules", () => {
  const out = lint([], NATIVE, ["all"], false);
  assert.match(out, /lint\/suspicious\/noVar/);
  assert.match(out, /lint\/nursery\/noImpliedEval/);
  assert.match(out, /lint\/suspicious\/noAlert/);
});

test("the recommended preset reports a stack returned from a tagged RESTlet", () => {
  const out = lint(
    ["biome-plugin-suitescript/presets/recommended"],
    "noStackInResponse.js",
  );
  assert.equal(
    (out.match(/Do not send a stack trace to the client/g) ?? []).length,
    3,
  );
});

test("noStackInResponse says a caught error written as a string carries its stack", () => {
  const out = lint(rule("noStackInResponse"), "noStackInResponse-suitelet.js");
  assert.equal(
    (
      out.match(
        /A NetSuite error turned into a string is its JSON, stack included/g,
      ) ?? []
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
    assert.doesNotMatch(out, new RegExp(`${callee}\\.promise\\(\\) throws`));
  }
  assert.match(
    out,
    /file\.load\.promise\(\) throws a TypeError in server scripts: N\/file has no module-level promise members there\. Call file\.load\(\) instead\./,
  );
  assert.match(out, /render\.xmlToPdf\.promise\(\) throws a TypeError/);
  assert.match(
    out,
    /runtime\.getCurrentUser\.promise\(\) throws a TypeError in server scripts: N\/runtime has no module-level promise members/,
  );
  assert.match(
    out,
    /https\.createSecureString\.promise\(\) throws a TypeError/,
  );
  assert.match(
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
  assert.match(
    out,
    /\u00d7 A subrecord of a standard-mode record has no 'commit\(\)' \(it throws a TypeError\)/,
  );
  assert.match(
    out,
    /\u00d7 A subrecord of a standard-mode record has no 'cancel\(\)' \(it throws a TypeError\)/,
  );
});

test("noMissingModules no longer asks for N/log", () => {
  assert.equal(count(lint(rule("noMissingModules"), "r-log.js")), 0);
});

test("Oracle runtime-failure rules fail the build", () => {
  const error = lint(rule("noSuiteQLTypeInSearch"), "r-server.js");
  assert.match(error, /\u00d7/);
});

test("noWeakHash fails the build on the calls verified to reject MD5 and SHA-1, and a SHA-1 certificate signer", () => {
  const found = messages(lint(rule("noWeakHash"), "noWeakHash.js")).filter(
    (line) => !line.includes("Some errors were emitted"),
  );
  assert.deepEqual(found, [
    "\u00d7 crypto.createHash() rejects MD5 at runtime (HASHING_ALGORITHM_IS_NO_LONGER_VALID); use SHA256 or SHA512.",
    "\u00d7 crypto.createHash() rejects SHA-1 at runtime (HASHING_ALGORITHM_IS_NO_LONGER_VALID); use SHA256 or SHA512.",
    "\u00d7 crypto.createHash() rejects SHA-1 at runtime (HASHING_ALGORITHM_IS_NO_LONGER_VALID); use SHA256 or SHA512.",
    "\u00d7 crypto.createHmac() rejects MD5 at runtime (HASHING_ALGORITHM_IS_NO_LONGER_VALID); use SHA256 or SHA512.",
    "\u00d7 crypto.createHmac() rejects SHA-1 at runtime (HASHING_ALGORITHM_IS_NO_LONGER_VALID); use SHA256 or SHA512.",
    "\u00d7 crypto.createHmac() rejects MD5 at runtime (HASHING_ALGORITHM_IS_NO_LONGER_VALID); use SHA256 or SHA512.",
    "\u00d7 crypto.createHmac() rejects SHA-1 at runtime (HASHING_ALGORITHM_IS_NO_LONGER_VALID); use SHA256 or SHA512.",
    "\u00d7 certificate.createSigner() accepts SHA-1, but sign() rejects it at runtime (HASHING_ALGORITHM_IS_NO_LONGER_VALID); use SHA256 or SHA512.",
    "\u00d7 certificate.createSigner() accepts SHA-1, but sign() rejects it at runtime (HASHING_ALGORITHM_IS_NO_LONGER_VALID); use SHA256 or SHA512.",
    "\u00d7 certificate.createSigner() accepts SHA-1, but sign() rejects it at runtime (HASHING_ALGORITHM_IS_NO_LONGER_VALID); use SHA256 or SHA512.",
  ]);
});

test("noServerLocaleDateString warns that the server's time zone is used, not the user's", () => {
  const found = messages(
    lint(rule("noServerLocaleDateString"), "noServerLocaleDateString.js"),
  );
  assert.equal(found.length, 5);
  assert.equal(
    found[0],
    "! toLocaleDateString() in a server script uses the server's time zone, not the user's time zone preference; use N/format's format.format() or pass an explicit timeZone option.",
  );
  assert.ok(found.every((line) => line.startsWith("! ")));
});

test("noGlobalShadowing warns that the binding hides the global, without claiming a failure", () => {
  const out = lint(rule("noGlobalShadowing"), "r-amd.js");
  assert.match(out, /'log' hides the global log/);
  assert.doesNotMatch(out, /\u00d7/);
});

/** The diagnostic lines (`\u00d7` error, `!` warning) without the code frames around them. */
const messages = (out: string) =>
  (out.match(/^ {2}[\u00d7!] .*$/gm) ?? []).map((line) => line.trim());

test("noModuleScopeApiCalls fails the build on governed calls and leaves the ones verified to work", () => {
  const found = messages(
    lint(rule("noModuleScopeApiCalls"), "r-module-scope.js"),
  );
  assert.ok(found.every((line) => line.startsWith("\u00d7")));
  assert.ok(
    found.includes(
      "\u00d7 record.load() costs governance units, which a script does not have at module scope; call it from an entry point.",
    ),
  );
  assert.ok(
    found.some((line) =>
      line.startsWith("\u00d7 getRange() on an N/search object costs"),
    ),
  );
  assert.ok(!found.some((line) => /getCurrentScript|createColumn/.test(line)));
});

test("preferEntryPointInit warns on the other N/ calls at module scope", () => {
  assert.deepEqual(
    messages(lint(rule("preferEntryPointInit"), "r-module-scope.js")),
    [
      "! runtime.getCurrentScript() runs at module scope; initialize it lazily from an entry point.",
      "! search.createColumn() runs at module scope; initialize it lazily from an entry point.",
      "! search.create() runs at module scope; initialize it lazily from an entry point.",
      "! cache.getCache() runs at module scope; initialize it lazily from an entry point.",
    ],
  );
});

test("requireApiVersion fails the build and says what is wrong with the tag", () => {
  const missing = lint(rule("requireApiVersion"), "tags-missing.ts");
  assert.match(missing, /\u00d7/);
  assert.match(missing, /Missing @NApiVersion 2\.1 tag/);
});

test("requireValidApiVersion says NetSuite refuses the tag", () => {
  assert.match(
    lint(rule("requireValidApiVersion"), "requireApiVersion-empty.js"),
    /No @NApiVersion value provided, so NetSuite refuses the file/,
  );
  assert.match(
    lint(rule("requireValidApiVersion"), "requireApiVersion-invalid.js"),
    /Invalid @NApiVersion value '3\.0'/,
  );
  assert.match(
    lint(rule("requireValidApiVersion"), "requireApiVersion.js"),
    /NetSuite reads this script as SuiteScript 1\.0/,
  );
});

test("noOldApiVersion only warns and points to Oracle's upgrade skill", () => {
  const out = lint(rule("noOldApiVersion"), "tags-bad.js");
  assert.doesNotMatch(out, /\u00d7/);
  assert.match(out, /@NApiVersion 2\.x/);
  assert.match(out, /netsuite-suitescript-upgrade/);
});

test("requireApiVersion21 warns on any file not tagged @NApiVersion 2.1", () => {
  // warn, not error: an untagged or 2.0-tagged custom module does not break under
  // a 2.1 entry script (ADR 0013 keeps error for what breaks).
  const untagged = lint(rule("requireApiVersion21"), "requireApiVersion21.js");
  assert.doesNotMatch(untagged, /\u00d7/);
  assert.match(untagged, /^\s*! Missing @NApiVersion 2\.1 tag/m);
  const old = lint(rule("requireApiVersion21"), "tags-bad.js");
  assert.doesNotMatch(old, /\u00d7/);
  assert.match(old, /^\s*! @NApiVersion 2\.x is not 2\.1/m);
});

test("noRequestDrivenAccess tells a request-driven file name from a folder, and claims nothing about where a name saves", () => {
  const out = lint(
    rule("noRequestDrivenAccess"),
    "noRequestDrivenAccess-file.js",
  );
  const name = /The file's name comes straight from the request[^\n]*/g;
  const folder = /The file's folder comes straight from the request[^\n]*/g;
  assert.equal((out.match(name) ?? []).length, 2);
  assert.equal((out.match(folder) ?? []).length, 2);
  for (const message of out.match(name) ?? [])
    assert.doesNotMatch(message, /where the file is saved/);
  assert.match(out, /\.\.\/\.\.\/malicious\.html/);
});

test("requireScriptType fails the build and says what is wrong with the tag", () => {
  const missing = lint(rule("requireScriptType"), "tags-missing.ts");
  assert.match(missing, /\u00d7/);
  assert.match(
    missing,
    /Missing @NScriptType tag; the returned entry points imply UserEventScript/,
  );
  assert.match(
    lint(rule("requireScriptType"), "noUnsupportedScriptType-20.js"),
    /Invalid @NScriptType value 'Bogus'/,
  );
});

test("noUnsupportedScriptType says NetSuite refuses the file", () => {
  assert.match(
    lint(rule("noUnsupportedScriptType"), "requireScriptType-empty.js"),
    /No @NScriptType value provided, so NetSuite refuses the file/,
  );
  assert.match(
    lint(rule("noUnsupportedScriptType"), "requireScriptType-invalid.js"),
    /NetSuite does not accept @NScriptType 'SuiteletScript'/,
  );
  assert.match(
    lint(rule("noUnsupportedScriptType"), "requireScriptType-unsupported.js"),
    /NetSuite does not accept @NScriptType 'EmailCapturePlugin'/,
  );
  assert.match(
    lint(
      rule("noUnsupportedScriptType"),
      "noUnsupportedScriptType-bank-parser.js",
    ),
    /NetSuite does not accept @NScriptType 'BankStatementParserPlugin'/,
  );
  assert.match(
    lint(
      rule("noUnsupportedScriptType"),
      "noUnsupportedScriptType-platform-extension.js",
    ),
    /NetSuite does not accept @NScriptType 'PlatformExtensionPlugin'/,
  );
  assert.match(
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
  assert.match(
    differ,
    /\u00d7 This JSDoc block has 2 @NScriptType tags; SDF uses the first one \('value'\)/,
  );
  const same = lint(rule("requireScriptType"), "requireScriptType-same-tag.js");
  assert.match(
    same,
    /! This JSDoc block has 2 @NScriptType tags; SDF uses the first one \('Suitelet'\)/,
  );
  assert.doesNotMatch(same, /\u00d7/);
});

test("noDeprecatedMember fails the build only on the verified failure, requestSuitelet's external", () => {
  const out = lint(rule("noDeprecatedMember"), "noDeprecatedMember.js");
  const errors = out
    .match(/^\s*\u00d7 .*$/gm)
    ?.filter((l) => !/Some errors/.test(l));
  assert.equal(errors?.length, 2);
  for (const line of errors ?? []) assert.match(line, /'external'/);
  assert.equal(out.match(/^\s*! /gm)?.length, 7);
});

test("requireArrayOption fails the build", () => {
  assert.match(
    lint(rule("requireArrayOption"), "requireArrayOption.js"),
    /\u00d7 email\.send\(\) throws unless 'cc' is an array/,
  );
});

test("the opt-in security rules fail the build for Critical and High pitfalls and only warn for the rest", () => {
  assert.match(
    lint(rule("noRequestDrivenAccess"), "noRequestDrivenAccess.js"),
    /\u00d7.*comes straight from the request/,
  );
  assert.match(
    lint(rule("noInsecureRandom"), "noInsecureRandom.js"),
    /\u00d7.*N\/crypto\/random/,
  );
  const csp = lint(rule("noUnsafeCsp"), "noUnsafeCsp.js");
  assert.match(csp, /'unsafe-inline'/);
  assert.doesNotMatch(csp, /\u00d7/);
  assert.doesNotMatch(
    lint(rule("noPublicSavedSearch"), "noPublicSavedSearch.js"),
    /\u00d7/,
  );
});

test("noBrowserGlobals points each missing server global to its N/ replacement", () => {
  const out = lint(rule("noBrowserGlobals"), "noBrowserGlobals-server.js");
  assert.match(out, /'btoa' does not exist in server scripts; use N\/encode/);
  assert.match(out, /'DOMParser' does not exist in server scripts; use N\/xml/);
  assert.match(
    out,
    /'setTimeout' does not exist in server scripts; use N\/task/,
  );
  assert.match(out, /'structuredClone' does not exist in server scripts\./);
  assert.doesNotMatch(out, /'globalThis'/);
});

test("noServerConsole fails the build: console is not defined in a server script", () => {
  const out = lint(rule("noServerConsole"), "noServerConsole.js");
  assert.match(out, /\u00d7/);
  assert.match(
    out,
    /console is not defined in server scripts, so console\.log\(\) throws; use log\.debug\(\) instead/,
  );
});

test("requireServerWidgetOptions fails the build on the options verified as required (C-003)", () => {
  const found = messages(
    lint(rule("requireServerWidgetOptions"), "r-server.js"),
  );
  assert.ok(found.includes("\u00d7 addButton() needs the 'id' option."));
  assert.ok(
    found.includes(
      "\u00d7 addSecretKeyField() needs the 'restrictToScriptIds' option.",
    ),
  );
});

test("noInsecureCookie fails the build on a literal cookie without its security attributes (#39)", () => {
  const found = messages(lint(rule("noInsecureCookie"), "r-server.js"));
  assert.ok(
    found.includes(
      "\u00d7 Set-Cookie needs the HttpOnly, Secure and SameSite attributes.",
    ),
  );
});

test("the recommended preset warns on a server Date rendered in the server's time zone", () => {
  const out = lint(
    ["biome-plugin-suitescript/presets/recommended"],
    "noServerLocaleDateString.js",
  );
  assert.equal((out.match(/uses the server's time zone/g) ?? []).length, 5);
});

test("search.createColumn with a field id is a warning in all, not in recommended", () => {
  const all = lint(
    ["biome-plugin-suitescript/presets/all"],
    "preferCreateColumnOptions.js",
  );
  assert.equal(
    (all.match(/Pass search\.createColumn\(\) an options object/g) ?? [])
      .length,
    4,
  );
  assert.doesNotMatch(all, /takes an options object, not positional/);
  const recommended = lint(
    ["biome-plugin-suitescript/presets/recommended"],
    "preferCreateColumnOptions.js",
  );
  assert.doesNotMatch(recommended, /search\.createColumn/);
});

test("a 2.0 or 2.x library is told that the entry script, not its tag, picks the engine", () => {
  const old = messages(
    lint(rule("noOldApiVersion"), "noOldApiVersion-library.js"),
  );
  assert.deepEqual(old, [
    "! @NApiVersion 2.x on a library does not choose its engine: the entry script that loads it does, and this module's code fails under any 2.0 entry script, which NetSuite removes in 2028.2. Tag it 2.1.",
  ]);
  const modern = messages(
    lint(rule("noModernSyntaxInSuiteScript20"), "noOldApiVersion-library.js"),
  ).filter((line) => !line.includes("Some errors were emitted"));
  assert.deepEqual(modern, [
    "\u00d7 An arrow function is SuiteScript 2.1 syntax, but this library is tagged @NApiVersion 2.x: a library's tag does not choose its engine, the entry script that loads it does, and this code fails under any 2.0 entry script. Tag it 2.1.",
  ]);
});

test("a 2.0 entry script keeps the messages about its own tag", () => {
  assert.match(
    lint(rule("noOldApiVersion"), "noOldApiVersion.js"),
    /@NApiVersion 2\.0 is removed in NetSuite 2028\.2/,
  );
  assert.match(
    lint(
      rule("noSuiteScript20SyntaxError"),
      "noModernSyntaxInSuiteScript20.js",
    ),
    /this script is tagged @NApiVersion 2\.x: NetSuite cannot parse it, so it refuses the script record/,
  );
  assert.match(
    lint(
      rule("noModernSyntaxInSuiteScript20"),
      "noSuiteScript20SyntaxError-runs.js",
    ),
    /this file is tagged @NApiVersion 2\.0, so it fails under SuiteScript 2\.0/,
  );
});

test("noSuiteScript20SyntaxError claims a run-time failure only for a 2.0 server script", () => {
  assert.match(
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
  assert.match(
    twoX,
    /tagged @NApiVersion 2\.x: NetSuite cannot parse it, so it refuses the script record\. Change the tag to 2\.1\./,
  );
  assert.doesNotMatch(twoX, /fails at run time/);
  const client = messages(
    lint(
      rule("noSuiteScript20SyntaxError"),
      "noSuiteScript20SyntaxError-client.js",
    ),
  ).filter((line) => !line.includes("Some errors were emitted"));
  assert.deepEqual(client, [
    "\u00d7 An arrow function is SuiteScript 2.1 syntax, but this script is tagged @NApiVersion 2.0: NetSuite cannot parse it, so it refuses the script record. Change the tag to 2.1.",
  ]);
});

test("requireApiVersion reports a second @NApiVersion in a block, since SDF reads only the first", () => {
  const differ = lint(
    rule("requireApiVersion"),
    "requireApiVersion-second-tag.js",
  );
  assert.match(
    differ,
    /\u00d7 This JSDoc block has 2 @NApiVersion tags; SDF and NetSuite use the first one \('2\.0'\)/,
  );
  const same = lint(rule("requireApiVersion"), "requireApiVersion-same-tag.js");
  assert.match(
    same,
    /! This JSDoc block has 2 @NApiVersion tags; SDF and NetSuite use the first one \('2\.1'\)/,
  );
  assert.doesNotMatch(same, /\u00d7/);
});

test("noStringCryptoKey tells a built key from a literal one", () => {
  const built = lint(rule("noStringCryptoKey"), "noStringCryptoKey-built.js");
  assert.equal((built.match(/not a string built with/g) ?? []).length, 6);
  assert.doesNotMatch(built, /a key in the source is no secret/);
  const literal = lint(rule("noStringCryptoKey"), "noStringCryptoKey.js");
  assert.doesNotMatch(literal, /not a string built with/);
});
