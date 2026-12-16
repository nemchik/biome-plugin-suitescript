import assert from "node:assert/strict";
import { test } from "node:test";
import { CASES } from "./cases.ts";
import { count, lint, rule } from "./helpers.ts";

for (const [name, fixture, expected] of CASES) {
  test(`${name} reports ${expected} in ${fixture}`, () => {
    assert.equal(count(lint(rule(name), fixture)), expected);
  });
}

const NATIVE = "native.js";

test("the minimal config keeps Biome's recommended rules and drops unused-parameter reports", () => {
  const out = lint([], NATIVE, ["minimal"], false);
  assert.match(out, /lint\/security\/noGlobalEval/);
  assert.doesNotMatch(out, /noUnusedFunctionParameters/);
  assert.doesNotMatch(out, /noImpliedEval|noVar/);
});

test("the recommended config adds the Oracle-backed native rules", () => {
  const out = lint([], NATIVE, ["recommended"], false);
  assert.match(out, /lint\/security\/noGlobalEval/);
  assert.match(out, /lint\/nursery\/noImpliedEval/);
  assert.doesNotMatch(out, /noVar/);
});

test("the all config adds the modernizing rules", () => {
  const out = lint([], NATIVE, ["all"], false);
  assert.match(out, /lint\/suspicious\/noVar/);
  assert.match(out, /lint\/nursery\/noImpliedEval/);
});

test("noMissingModules no longer asks for N/log", () => {
  assert.equal(count(lint(rule("noMissingModules"), "r-log.js")), 0);
});

test("Oracle runtime-failure rules fail the build and the low-confidence styles only warn", () => {
  const error = lint(rule("noSuiteQLTypeInSearch"), "r-server.js");
  assert.match(error, /×/);
  const warning = lint(rule("noWeakHash"), "r-server.js");
  assert.doesNotMatch(warning, /×.*MD5/);
});

test("requireApiVersion fails the build and says what is wrong with the tag", () => {
  const missing = lint(rule("requireApiVersion"), "tags-missing.ts");
  assert.match(missing, /×/);
  assert.match(missing, /Missing @NApiVersion 2\.1 tag/);
  assert.match(
    lint(rule("requireApiVersion"), "requireApiVersion-empty.js"),
    /No @NApiVersion value provided/,
  );
  assert.match(
    lint(rule("requireApiVersion"), "requireApiVersion-invalid.js"),
    /Invalid @NApiVersion value '3\.0'/,
  );
});

test("noOldApiVersion only warns and points to Oracle's upgrade skill", () => {
  const out = lint(rule("noOldApiVersion"), "tags-bad.js");
  assert.doesNotMatch(out, /×/);
  assert.match(out, /@NApiVersion 2\.x/);
  assert.match(out, /netsuite-suitescript-upgrade/);
});

test("noDeprecatedMember fails the build only on the verified failure, requestSuitelet's external", () => {
  const out = lint(rule("noDeprecatedMember"), "noDeprecatedMember.js");
  const errors = out
    .match(/^\s*× .*$/gm)
    ?.filter((l) => !/Some errors/.test(l));
  assert.equal(errors?.length, 2);
  for (const line of errors ?? []) assert.match(line, /'external'/);
  assert.equal(out.match(/^\s*! /gm)?.length, 7);
});

test("requireArrayOption fails the build", () => {
  assert.match(
    lint(rule("requireArrayOption"), "requireArrayOption.js"),
    /× email\.send\(\) throws unless 'cc' is an array/,
  );
});
