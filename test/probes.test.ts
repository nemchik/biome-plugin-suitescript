import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { extractTypings } from "../scripts/typings-extract.ts";

// Runs a probe's `run()` in Node against stub N/ modules, to catch probe bugs
// before a deploy. Each stub copies a behavior a sandbox run recorded (#228's
// first run of the 1.0 batch), never a guess at the platform.

const probesDir = fileURLToPath(
  new URL("../verification/probes/", import.meta.url),
);

type Fn = (...args: never[]) => unknown;
type Result = Record<string, unknown>;

/** Loads a probe module, calls its `run()` with the given stub modules and returns the result as JSON gives it. */
function runProbe(
  slug: string,
  modules: Record<string, unknown>,
  context: Record<string, unknown> = {},
  globals: Record<string, unknown> = {},
  params: Record<string, string> = {},
): Result {
  let deps: string[] = [];
  let factory: Fn | undefined;
  const source = readFileSync(join(probesDir, `${slug}.js`), "utf8");
  runInNewContext(source, {
    ...globals,
    define: (d: string[], f: Fn) => {
      deps = d;
      factory = f;
    },
  });
  assert.ok(factory, `${slug} did not call define`);
  const probe = (factory as (...args: unknown[]) => { run: Fn })(
    ...deps.map((dep) => modules[dep]),
  );
  // The runner sends the result as JSON, so compare what survives that.
  return JSON.parse(
    JSON.stringify(
      (probe.run as (...args: unknown[]) => Result)(params, context),
    ),
  );
}

/** A SuiteScript-style error, as `error.create` gives one. */
function nsError(name: string, message: string) {
  return Object.assign(new Error(message), { name });
}

/**
 * A record stub. Setters return the record for chaining, as SuiteScript's do;
 * it carries the internal keys a serialised journal leaked in the first run.
 */
function stubRecord(isDynamic: boolean, options: { getText?: Fn } = {}) {
  const lines: Record<string, unknown>[] = [];
  let current: Record<string, unknown> | undefined;
  const values: Record<string, unknown> = {};
  const rec: Record<string, unknown> = {
    commitLine() {
      if (!current?.account) {
        throw nsError("USER_ERROR", "Please enter value(s) for: Account");
      }
      lines.push(current);
      current = undefined;
      return rec;
    },
    findSublistLineWithValue: ({ value }: { value: unknown }) =>
      lines.findIndex((line) => line.memo === value),
    getCurrentSublistValue: ({ fieldId }: { fieldId: string }) =>
      current?.[fieldId],
    getLineCount: () => lines.length,
    getSublistValue({ fieldId, line }: { fieldId: string; line: number }) {
      if (isDynamic && !lines[line]) {
        throw nsError("SSS_INVALID_SUBLIST_OPERATION", "invalid line");
      }
      return lines[line]?.[fieldId];
    },
    getText:
      options.getText ??
      (({ fieldId }: { fieldId: string }) => String(values[fieldId])),
    getValue: ({ fieldId }: { fieldId: string }) => values[fieldId],
    insertLine({ line }: { line: number }) {
      lines.splice(line, 0, {});
      return rec;
    },
    isDynamic,
    nluser: "internal user id",
    selectNewLine() {
      current = {};
      return rec;
    },
    setCurrentSublistValue({
      fieldId,
      value,
    }: {
      fieldId: string;
      value: unknown;
    }) {
      if (current) current[fieldId] = value;
      return rec;
    },
    setValue({ fieldId, value }: { fieldId: string; value: unknown }) {
      values[fieldId] = value;
      return rec;
    },
  };
  if (!isDynamic) {
    rec.setSublistValue = ({
      fieldId,
      line,
      value,
    }: {
      fieldId: string;
      line: number;
      value: unknown;
    }) => {
      lines[line] = { ...lines[line], [fieldId]: value };
      return rec;
    };
  }
  return rec;
}

const stubRecordModule = (options: { getText?: Fn } = {}) => ({
  create: ({ isDynamic = false }: { isDynamic?: boolean }) =>
    stubRecord(isDynamic, options),
});

test("record-mode-mismatch returns no Record, only plain values", () => {
  const result = runProbe("record-mode-mismatch", {
    "N/record": stubRecordModule(),
  });
  const text = JSON.stringify(result);
  assert.doesNotMatch(text, /nluser/, "a serialised Record leaked");
  assert.equal(
    result["dynamic: selectNewLine (matched)"],
    "returned the record",
  );
});

test("record-decimal-trailing-zeros keeps getValue when getText throws", () => {
  const getText = () => {
    throw nsError(
      "SSS_INVALID_API_USAGE",
      "You must use getValue to return the value set with setValue",
    );
  };
  const result = runProbe(
    "record-decimal-trailing-zeros",
    { "N/record": stubRecordModule({ getText }) },
    { scratch: { recordType: "customrecord_x_sc" } },
  );
  assert.deepEqual(result["name set to 616.00: getValue"], {
    getValue: 616,
    typeofGetValue: "number",
  });
  assert.match(
    String(result["name set to 616.00: getText"]),
    /^THROWS: SSS_INVALID_API_USAGE/,
  );
});

test("strict-mode's strict undeclared assignment can throw", () => {
  const result = runProbe("strict-mode", {});
  assert.equal(result["undeclared assignment, no directive"], "assigned");
  assert.match(
    String(result["undeclared assignment, 'use strict'"]),
    /^THROWS: ReferenceError/,
  );
});

/**
 * An `N/https` stub whose `SecureString.hmac` wants `keyEncoding` with a
 * SecureString key, as the first run showed.
 */
function stubHttps() {
  const secureString = (): Record<string, unknown> => {
    const s: Record<string, unknown> = {
      hash: () => secureString(),
      hmac: (options: { key?: unknown; keyEncoding?: unknown }) => {
        const key = options.key as { isSecureString?: boolean } | undefined;
        if (key?.isSecureString && options.keyEncoding === undefined) {
          throw nsError(
            "SSS_MISSING_REQD_ARGUMENT",
            "missing options.keyEncoding",
          );
        }
        return secureString();
      },
      isSecureString: true,
    };
    return s;
  };
  return {
    createSecretKey: () => ({}),
    createSecureString: () => secureString(),
    Encoding: { HEX: "HEX", UTF_8: "UTF_8" },
    HashAlg: { MD5: "MD5", SHA1: "SHA1", SHA256: "SHA256", SHA512: "SHA512" },
  };
}

const stubCrypto = {
  createCipher: () => ({ final: () => ({}), update: () => undefined }),
  createDecipher: () => ({ final: () => "", update: () => undefined }),
  createHmac: () => ({ digest: () => "", update: () => undefined }),
  createSecretKey: () => ({}),
  EncryptionAlg: { AES: "AES" },
  HashAlg: { MD5: "MD5", SHA1: "SHA1", SHA256: "SHA256", SHA512: "SHA512" },
};

for (const slug of ["https-securestring-hash", "crypto-api-secret"]) {
  test(`${slug} passes keyEncoding with a SecureString key`, () => {
    const result = runProbe(slug, {
      "N/crypto": stubCrypto,
      "N/encode": {
        Encoding: { BASE_64: "BASE_64", HEX: "HEX", UTF_8: "UTF_8" },
      },
      "N/https": stubHttps(),
    });
    const secureKeyCases = Object.entries(result).filter(
      ([key]) => /hmac/.test(key) && /SecureString/.test(key),
    );
    assert.ok(secureKeyCases.length > 0, "no SecureString-key hmac case");
    for (const [key, value] of secureKeyCases) {
      if (/no keyEncoding/.test(key)) continue;
      assert.doesNotMatch(String(value), /keyEncoding/, key);
    }
  });
}

test("crypto-api-secret calls createHmac with the real key and the algorithm as a string and as HashAlg", () => {
  // The string form was only tried with a string key, which failed before
  // the algorithm was checked (#230). Each case must reach createHmac with
  // the key from the API secret.
  const realKey = { from: "secret" };
  const calls: Array<{ algorithm: unknown; key: unknown }> = [];
  const result = runProbe("crypto-api-secret", {
    "N/crypto": {
      ...stubCrypto,
      createHmac: (options: { algorithm: unknown; key: unknown }) => {
        calls.push(options);
        return stubCrypto.createHmac();
      },
      createSecretKey: ({ secret }: { secret?: string }) =>
        secret === "custsecret_bps_crypto_probe" ? realKey : {},
    },
    "N/encode": {
      Encoding: { BASE_64: "BASE_64", HEX: "HEX", UTF_8: "UTF_8" },
    },
    "N/https": stubHttps(),
  });
  for (const name of ["MD5", "SHA1", "SHA256"]) {
    for (const key of [
      `createHmac with the string '${name}' and the secret`,
      `createHmac with HashAlg.${name} and the secret`,
    ]) {
      assert.equal(result[key], "digest string, length 0", key);
    }
    assert.ok(
      calls.some((c) => c.algorithm === name && c.key === realKey),
      `createHmac never got '${name}' with the real key`,
    );
  }
});

test("serverwidget-options reports FieldType.DATETIME and adds a field and a column with it", () => {
  // The type definitions have no FieldType.DATETIME (C-004), so the stub
  // leaves it out: the probe must report that and still try both calls.
  const control = () => ({ id: "x" });
  const ui = {
    createForm: () => ({
      addButton: control,
      addField: control,
      addSecretKeyField: control,
      addSublist: () => ({ addField: control }),
    }),
    createList: () => ({
      addColumn: (o: { type: unknown }) => {
        if (o.type === undefined) {
          throw nsError("SSS_MISSING_REQD_ARGUMENT", "options.type");
        }
        return control();
      },
    }),
    FieldType: { CHECKBOX: "checkbox", DATETIMETZ: "datetimetz", TEXT: "text" },
    SublistType: { LIST: "list" },
  };
  const result = runProbe("serverwidget-options", { "N/ui/serverWidget": ui });
  assert.deepEqual(result["FieldType.DATETIME"], {
    typeof: "undefined",
    value: "undefined",
  });
  assert.equal(result["addField FieldType.DATETIME"], true);
  assert.match(
    String(result["List.addColumn FieldType.DATETIME"]),
    /^THROWS: SSS_MISSING_REQD_ARGUMENT/,
  );
  assert.ok("typeof FieldType.DATETIME" in result, "the existing keys stay");
});

/** Like runProbe, for a probe whose `run()` returns a Promise. */
async function runProbeAsync(
  slug: string,
  modules: Record<string, unknown>,
  context: Record<string, unknown> = {},
  params: Record<string, string> = {},
): Promise<Result> {
  let deps: string[] = [];
  let factory: Fn | undefined;
  runInNewContext(readFileSync(join(probesDir, `${slug}.js`), "utf8"), {
    define: (d: string[], f: Fn) => {
      deps = d;
      factory = f;
    },
  });
  assert.ok(factory, `${slug} did not call define`);
  const probe = (factory as (...args: unknown[]) => { run: Fn })(
    ...deps.map((dep) => modules[dep]),
  );
  const value = await (probe.run as (...args: unknown[]) => unknown)(
    params,
    context,
  );
  return JSON.parse(JSON.stringify(value));
}

const scratchContext = {
  scratch: { folderId: 1, prefix: "ssv-run-", recordType: "customrecord_x_sc" },
};

test("server-promises-record creates, saves, loads and deletes a scratch record through N/record promises, returning no id", async () => {
  const steps: string[] = [];
  const saved: Record<string, Record<string, unknown>> = {};
  const makeRecord = (values: Record<string, unknown> = {}) => {
    const rec: Record<string, unknown> = {
      getValue: ({ fieldId }: { fieldId: string }) => values[fieldId],
      nluser: "internal user id",
      save: {
        promise: () => {
          steps.push("save");
          saved["8642"] = { ...values };
          return Promise.resolve(8642);
        },
      },
      setValue({ fieldId, value }: { fieldId: string; value: unknown }) {
        values[fieldId] = value;
        return rec;
      },
    };
    return rec;
  };
  const record = {
    create: {
      promise: ({ type }: { type: string }) => {
        steps.push(`create ${type}`);
        return Promise.resolve(makeRecord());
      },
    },
    delete: {
      promise: ({ id, type }: { id: number; type: string }) => {
        steps.push(`delete ${type}`);
        return id === 8642
          ? Promise.resolve(id)
          : Promise.reject(nsError("RCRD_DSNT_EXIST", "missing"));
      },
    },
    load: {
      promise: ({ id, type }: { id: number; type: string }) => {
        steps.push(`load ${type}`);
        const values = saved[String(id)];
        return values
          ? Promise.resolve(makeRecord({ ...values }))
          : Promise.reject(nsError("RCRD_DSNT_EXIST", "missing"));
      },
    },
  };
  const result = await runProbeAsync(
    "server-promises-record",
    { "N/record": record },
    scratchContext,
  );
  assert.deepEqual(steps, [
    "create customrecord_x_sc",
    "save",
    "load customrecord_x_sc",
    "delete customrecord_x_sc",
  ]);
  assert.match(String(saved["8642"]?.name), /^ssv-run-/);
  for (const key of [
    "record.create.promise",
    "rec.save.promise",
    "record.load.promise",
    "record.delete.promise",
  ]) {
    assert.match(JSON.stringify(result[key]), /resolved/, key);
  }
  const out = JSON.stringify(result);
  assert.doesNotMatch(out, /8642/, "the probe returned a record id");
  assert.doesNotMatch(out, /nluser/, "a serialised Record leaked");
});

test("server-promises-record reports a rejection and a synchronous throw, and stops after a failed step", async () => {
  const later = {
    promise: () => {
      throw nsError("SHOULD_NOT_RUN", "x");
    },
  };
  const rejecting = await runProbeAsync(
    "server-promises-record",
    {
      "N/record": {
        create: {
          promise: () =>
            Promise.reject(nsError("SSS_INVALID_API", "no promise")),
        },
        delete: later,
        load: later,
      },
    },
    scratchContext,
  );
  assert.equal(
    rejecting["record.create.promise"],
    "REJECTS: SSS_INVALID_API: no promise",
  );
  assert.doesNotMatch(JSON.stringify(rejecting), /SHOULD_NOT_RUN/);

  const throwing = await runProbeAsync(
    "server-promises-record",
    {
      "N/record": {
        create: {
          promise: () => {
            throw nsError("SSS_INVALID_API", "sync");
          },
        },
        delete: later,
        load: later,
      },
    },
    scratchContext,
  );
  assert.equal(
    throwing["record.create.promise"],
    "THROWS: SSS_INVALID_API: sync",
  );
});

test("governance-lookup-fields measures submitFields, lookupFields and load on a scratch record, returning no id", () => {
  // C-037 (#234): the sources price submitFields on a custom record at 2 and
  // at 10. The stub charges made-up units per call so each measurement can be
  // told apart; they are not the platform's prices.
  let remaining = 1000;
  const charge =
    <T>(units: number, value: T) =>
    (..._args: unknown[]) => {
      remaining -= units;
      return value;
    };
  const submitted: unknown[] = [];
  const rec = {
    save: charge(3, 9753),
    setValue: () => rec,
  };
  const result = runProbe(
    "governance-lookup-fields",
    {
      "N/record": {
        create: charge(0, rec),
        delete: charge(4, 9753),
        load: charge(5, { getValue: () => "x" }),
        submitFields: (options: unknown) => {
          submitted.push(options);
          remaining -= 7;
          return 9753;
        },
      },
      "N/runtime": {
        getCurrentScript: () => ({ getRemainingUsage: () => remaining }),
      },
      "N/search": {
        create: () => ({
          run: () => ({ getRange: () => [{ id: "4321" }] }),
        }),
        lookupFields: charge(1, { name: "x" }),
      },
    },
    scratchContext,
  );
  assert.equal(result["record.submitFields on a scratch record"], 7);
  assert.equal(result["search.lookupFields on a scratch record"], 1);
  assert.equal(result["record.load on a scratch record"], 5);
  assert.equal(result["search.lookupFields on a customer"], 1);
  assert.equal(result["record.load on a customer"], 5);
  assert.match(
    JSON.stringify(submitted),
    /"type":"customrecord_x_sc".*"name":"ssv-run-/,
  );
  assert.doesNotMatch(JSON.stringify(result), /9753|4321/);
});

test("governance-lookup-fields still measures the scratch record when no customer is found", () => {
  let remaining = 1000;
  const rec = { save: () => 1, setValue: () => rec };
  const result = runProbe(
    "governance-lookup-fields",
    {
      "N/record": {
        create: () => rec,
        delete: () => 1,
        load: () => ({}),
        submitFields: () => {
          remaining -= 2;
          return 1;
        },
      },
      "N/runtime": {
        getCurrentScript: () => ({ getRemainingUsage: () => remaining }),
      },
      "N/search": {
        create: () => ({ run: () => ({ getRange: () => [] }) }),
        lookupFields: () => ({}),
      },
    },
    scratchContext,
  );
  assert.equal(result.search, "no customer found");
  assert.equal(result["record.submitFields on a scratch record"], 2);
});

test("suitelet-write-error writes the error the way its parameter says and returns nothing", () => {
  // noStackInResponse (#234): what reaches the body when a Suitelet writes a
  // caught SuiteScriptError. The host replays each recorded call with the
  // same argument, so the probe must hand write() the error itself.
  const thrown = nsError("INVALID_RCRD_TYPE", "The record type is invalid.");
  const writes: unknown[] = [];
  const response = { write: (o: unknown) => writes.push(o) };
  const modules = {
    "N/search": {
      create: () => {
        throw thrown;
      },
    },
  };
  const load = (kind: string) => {
    writes.length = 0;
    let deps: string[] = [];
    let factory: Fn | undefined;
    runInNewContext(
      readFileSync(join(probesDir, "suitelet-write-error.js"), "utf8"),
      {
        define: (d: string[], f: Fn) => {
          deps = d;
          factory = f;
        },
      },
    );
    const probe = (factory as (...args: unknown[]) => { run: Fn })(
      ...deps.map((dep) => modules[dep as keyof typeof modules]),
    );
    return (probe.run as (...args: unknown[]) => unknown)(
      { kind },
      { response },
    );
  };
  assert.equal(load("bare"), undefined);
  assert.equal(writes[0], thrown);
  load("string");
  assert.equal(writes[0], String(thrown));
  load("output");
  // The probe's object literal comes from another realm, so compare fields.
  const written = writes[0] as { output?: unknown };
  assert.deepEqual(Object.keys(written), ["output"]);
  assert.equal(written.output, thrown);
});

test("certificate-signing signs and verifies with each algorithm and reports each step", () => {
  // #230: SHA-1 signing with a real certificate. The stub refuses SHA1 at
  // createSigner so the test can see that a refused step ends its case and
  // the others still run; that is not a claim about the platform.
  const calls: string[] = [];
  const signer = (algorithm: string) => ({
    sign: () => {
      calls.push(`sign ${algorithm}`);
      return "c2lnbmF0dXJl";
    },
    update: () => calls.push(`update ${algorithm}`),
  });
  const result = runProbe("certificate-signing", {
    "N/crypto/certificate": {
      createSigner: ({
        algorithm,
        certId,
      }: {
        algorithm: string;
        certId: string;
      }) => {
        if (certId !== "custcertificate_bps_probe") {
          throw nsError("INVALID_CERTIFICATE_ID", "missing");
        }
        if (algorithm === "SHA1") {
          throw nsError("INVALID_ALGORITHM", "Invalid algorithm: SHA1");
        }
        return signer(algorithm);
      },
      createVerifier: ({ algorithm }: { algorithm: string }) => ({
        update: () => calls.push(`verifier update ${algorithm}`),
        verify: ({ signature }: { signature: string }) => {
          calls.push(`verify ${algorithm}`);
          assert.equal(signature, "c2lnbmF0dXJl");
        },
      }),
      HashAlg: { SHA256: "SHA256" },
    },
  });
  assert.match(
    String(result["sign with the string 'SHA1'"]),
    /^THROWS at createSigner: INVALID_ALGORITHM/,
  );
  assert.equal(
    result["sign with the string 'SHA256'"],
    "signature string, length 12",
  );
  assert.equal(
    result["verify with the string 'SHA256'"],
    "verify returned undefined",
  );
  assert.ok(calls.includes("verify SHA256"));
  assert.match(
    String(result["sign with the string 'SHA256' and a missing certificate"]),
    /^THROWS at createSigner: INVALID_CERTIFICATE_ID/,
  );
  assert.doesNotMatch(JSON.stringify(result), /c2lnbmF0dXJl/);
});

test("suiteql-transaction-lines filters every query to a few picked transactions", () => {
  // A permissioned RESTlet probe gets about 45 s through its slot. Unbounded
  // COUNT(*) over transactionline, and then MAX(id) to bound it, both timed
  // out in a populated sandbox (#228). So the only cheap shapes are a ROWNUM
  // pick of a few ids and queries filtered to those ids.
  const queries: string[] = [];
  const picked = [4242, 4243, 4244];
  const result = runProbe("suiteql-transaction-lines", {
    "N/query": {
      runSuiteQL: ({
        query,
        params = [],
      }: {
        query: string;
        params?: unknown[];
      }) => {
        queries.push(query);
        const slow = () =>
          nsError("SSS_REQUEST_TIME_EXCEEDED", `too slow: ${query}`);
        if (/\bMAX\(/i.test(query)) throw slow();
        if (/\btransactionline\b/i.test(query) && /COUNT\(/i.test(query)) {
          throw slow();
        }
        if (/\bROWNUM\s*<=\s*\d+/i.test(query)) {
          const ids = params[0] === "SalesOrd" ? picked : [];
          return { asMappedResults: () => ids.map((id) => ({ id })) };
        }
        const list = /\bIN \(((?:\?, )*\?)\)/.exec(query)?.[1];
        const filtered = list?.split("?").length === params.length + 1;
        if (!filtered && /\btransaction(line)?\b/i.test(query)) {
          throw slow();
        }
        assert.deepEqual([...params], picked, query);
        return {
          asMappedResults: () => [
            { id: 4242, n: 1 },
            { id: 4243, n: 1 },
          ],
        };
      },
    },
  });
  assert.ok(queries.length > 2, "the probe ran no queries");
  const out = JSON.stringify(result);
  assert.doesNotMatch(out, /SSS_REQUEST_TIME_EXCEEDED|THROWS/);
  assert.doesNotMatch(out, /424\d/, "the probe returned a real id");
});

test("suiteql-transaction-lines picks transactions of several types and reports each", () => {
  // The first rerun's single ROWNUM pick drew five transactions of one type,
  // so every DISTINCT and GROUP BY query returned one row with or without
  // BUILTIN.DF and could not show a difference (#228). Picks go per type,
  // each its own ROWNUM query, and a type with no records counts 0.
  const byType: Record<string, number[]> = {
    CustInvc: [5101, 5102],
    Journal: [],
    SalesOrd: [5201, 5202],
  };
  const pickQueries: string[] = [];
  let listParams: unknown[] | undefined;
  const result = runProbe("suiteql-transaction-lines", {
    "N/query": {
      runSuiteQL: ({
        query,
        params = [],
      }: {
        query: string;
        params?: unknown[];
      }) => {
        if (/\bROWNUM\b/i.test(query)) {
          pickQueries.push(query);
          assert.match(query, /\bt\.type = \?/, query);
          assert.equal(params.length, 1, query);
          const ids = byType[String(params[0])];
          assert.ok(ids, `unexpected type ${String(params[0])}`);
          return { asMappedResults: () => ids.map((id) => ({ id })) };
        }
        listParams = params;
        return { asMappedResults: () => [] };
      },
    },
  });
  assert.equal(pickQueries.length, 3, "one pick query per declared type");
  assert.deepEqual(
    [...(listParams ?? [])].sort(),
    [5101, 5102, 5201, 5202],
    "the IN list is every type's picks",
  );
  const picked = result["picked transactions"] as { value: unknown };
  assert.deepEqual(picked.value, { CustInvc: 2, Journal: 0, SalesOrd: 2 });
  const types = result["picked types"] as { value: unknown };
  assert.equal(types.value, 2);
  assert.doesNotMatch(JSON.stringify(result), /5[12]0\d/);
});

test("suiteql-transaction-lines breaks the picked lines down by type, reading only the picked transactions", () => {
  // Rerun 4 counted 36 mainline 'T' rows over 9 transactions; an admin
  // SuiteQL check (not probe output) suggested every journal line is 'T'.
  // The probe reports the lines per type so the page rests on probe output,
  // and every query on the transaction tables stays filtered to the picks.
  const byType: Record<string, number[]> = {
    CustInvc: [6101],
    Journal: [6201, 6202],
    SalesOrd: [6301],
  };
  const lines = [
    { item: null, mainline: "T", transaction: 6101 },
    { item: 7001, mainline: "F", transaction: 6101 },
    { item: 7002, mainline: "F", transaction: 6101 },
    { item: null, mainline: "T", transaction: 6201 },
    { item: null, mainline: "T", transaction: 6201 },
    { item: null, mainline: "T", transaction: 6202 },
    { item: null, mainline: "T", transaction: 6202 },
    { item: null, mainline: "T", transaction: 6301 },
    { item: 7003, mainline: "F", transaction: 6301 },
    { item: null, mainline: null, transaction: 6301 },
  ];
  const result = runProbe("suiteql-transaction-lines", {
    "N/query": {
      runSuiteQL: ({
        query,
        params = [],
      }: {
        query: string;
        params?: unknown[];
      }) => {
        assert.doesNotMatch(query, /\b(MAX|MIN)\(|\bORDER BY\b/i, query);
        if (/\bROWNUM\b/i.test(query)) {
          const ids = byType[String(params[0])] ?? [];
          return { asMappedResults: () => ids.map((id) => ({ id })) };
        }
        const list = /\bIN \(((?:\?, )*\?)\)/.exec(query)?.[1];
        assert.equal(list?.split("?").length, params.length + 1, query);
        assert.deepEqual([...params].sort(), [6101, 6201, 6202, 6301], query);
        if (/\btransactionline\b/i.test(query)) {
          return { asMappedResults: () => lines.map((line) => ({ ...line })) };
        }
        return { asMappedResults: () => [] };
      },
    },
  });
  const breakdown = result["lines by type"] as { value: unknown };
  assert.deepEqual(breakdown.value, {
    CustInvc: {
      lines: 3,
      "mainline 'F'": 2,
      "mainline 'F' with item": 2,
      "mainline 'T'": 1,
      "mainline 'T' with item": 0,
      "mainline NULL": 0,
      "mainline other": 0,
      "transactions picked": 1,
    },
    Journal: {
      lines: 4,
      "mainline 'F'": 0,
      "mainline 'F' with item": 0,
      "mainline 'T'": 4,
      "mainline 'T' with item": 0,
      "mainline NULL": 0,
      "mainline other": 0,
      "transactions picked": 2,
    },
    SalesOrd: {
      lines: 3,
      "mainline 'F'": 1,
      "mainline 'F' with item": 1,
      "mainline 'T'": 1,
      "mainline 'T' with item": 0,
      "mainline NULL": 1,
      "mainline other": 0,
      "transactions picked": 1,
    },
  });
  assert.ok("rows: mainline = 'T'" in result, "the existing keys stay");
  assert.doesNotMatch(JSON.stringify(result), /6[123]0\d|700\d/);
});

test("record-sublist-line-index commits a dynamic line with an account it never returns", () => {
  const result = runProbe("record-sublist-line-index", {
    "N/query": {
      runSuiteQL: () => ({ asMappedResults: () => [{ id: 4242 }] }),
    },
    "N/record": stubRecordModule(),
  });
  assert.equal(result["dynamic: commitLine"], "ok");
  assert.equal(result["dynamic: getLineCount"], 1);
  assert.doesNotMatch(JSON.stringify(result), /4242/);
});

test("a probe that saves a .js or .html file declares the JS / HTML upload permission", () => {
  // At 2026.2, LIST_FILECABINET FULL alone gave INSUFFICIENT_PERMISSION
  // naming "Allow JS / HTML Uploads" when a probe saved a .js file.
  const savers = readdirSync(probesDir)
    .filter((file) => file.endsWith(".js"))
    .filter((file) =>
      /file\.Type\.(JAVASCRIPT|HTMLDOC)/.test(
        readFileSync(join(probesDir, file), "utf8"),
      ),
    );
  assert.ok(savers.includes("amd-module-loading.js"));
  for (const file of savers) {
    assert.match(
      readFileSync(join(probesDir, file), "utf8"),
      /@permission ADMI_ALLOW_JS_HTML_UPLOAD \w+/,
      file,
    );
  }
});

test("server-promises-modules saves, loads and deletes a scratch file, mails the running user by promise and calls render, returning no id", async () => {
  // #192 batch 3: whether N/file, N/email and N/render promise APIs work on
  // the server is what the probe asks, so the stubs give one of each outcome
  // to check the probe's reporting, not to claim one.
  const steps: string[] = [];
  const created: Record<string, unknown>[] = [];
  const fileModule = {
    create(options: Record<string, unknown>) {
      created.push(options);
      return {
        name: options.name,
        save: Object.assign(() => 8642, {
          promise: () => {
            steps.push("save.promise");
            return Promise.resolve(8642);
          },
        }),
      };
    },
    delete: Object.assign(({ id }: { id: number }) => {
      steps.push(`delete ${id}`);
    }, {}),
    load: Object.assign(() => undefined, {
      promise: ({ id }: { id: number }) => {
        steps.push(`load.promise ${id}`);
        return Promise.resolve({ name: created[0]?.name });
      },
    }),
    Type: { PLAINTEXT: "PLAINTEXT" },
  };
  const sent: Record<string, unknown>[] = [];
  const emailModule = {
    send: Object.assign(
      () => {
        throw new Error("the synchronous send must not run");
      },
      {
        promise: (options: Record<string, unknown>) => {
          sent.push(options);
          return Promise.resolve(undefined);
        },
      },
    ),
  };
  const renderModule = {
    xmlToPdf: () => ({ fileType: "PDF" }),
  };
  const result = await runProbeAsync(
    "server-promises-modules",
    {
      "N/email": emailModule,
      "N/file": fileModule,
      "N/render": renderModule,
      "N/runtime": { getCurrentUser: () => ({ id: 4242 }) },
    },
    scratchContext,
  );
  assert.equal(created[0]?.folder, 1);
  assert.equal(sent.length, 1);
  assert.equal(sent[0]?.author, 4242);
  assert.equal(JSON.stringify(sent[0]?.recipients), "[4242]");
  assert.match(String(sent[0]?.subject), /^ssv-run-/);
  assert.equal(result["running user id is a number"], true);
  assert.match(String(created[0]?.name), /^ssv-run-/);
  assert.deepEqual(steps, ["save.promise", "load.promise 8642", "delete 8642"]);
  assert.deepEqual(result["with .promise"], {
    "N/email": ["send"],
    "N/file": ["load"],
    "N/render": [],
  });
  assert.deepEqual(result["File.save.promise"], {
    resolved: "an id of type number",
  });
  assert.deepEqual(result["file.load.promise"], {
    resolved: "name matches: true",
  });
  assert.match(String(result["file.delete.promise"]), /^no \.promise member/);
  assert.deepEqual(result["email.send.promise"], {
    resolved: "resolved to undefined",
  });
  assert.equal(result["email.send (synchronous control)"], undefined);
  assert.match(String(result["render.xmlToPdf.promise"]), /^no \.promise/);
  assert.equal(result["render.xmlToPdf (synchronous control)"], "fileType PDF");
  assert.doesNotMatch(JSON.stringify(result), /8642/);
});

test("server-locale-timezone sets the time zone preferences beside the Date and Intl output, and reports a failed read", () => {
  const result = runProbe("server-locale-timezone", {
    "N/config": {
      load: ({ type }: { type: string }) => {
        if (type === "companyinformation") {
          throw nsError("INSUFFICIENT_PERMISSION", "no access");
        }
        return {
          getText: () => "(GMT-08:00) Pacific Time",
          getValue: () => "America/Los_Angeles",
        };
      },
      Type: {
        COMPANY_INFORMATION: "companyinformation",
        USER_PREFERENCES: "userpreferences",
      },
    },
    "N/format": {
      format: ({ value }: { value: Date }) => `formatted ${value.getTime()}`,
      Type: { DATETIME: "datetime" },
    },
    "N/runtime": {
      getCurrentUser: () => ({
        getPreference: ({ name }: { name: string }) =>
          name === "TIMEZONE" ? "America/Los_Angeles" : "",
        id: 4242,
      }),
    },
  });
  assert.equal(
    result["runtime user preference TIMEZONE"],
    "America/Los_Angeles",
  );
  assert.deepEqual(result["config user preferences TIMEZONE"], {
    text: "(GMT-08:00) Pacific Time",
    value: "America/Los_Angeles",
  });
  assert.match(
    String(result["config company information timezone"]),
    /^THROWS: INSUFFICIENT_PERMISSION/,
  );
  assert.equal(result["format.format DATETIME"], "formatted 1356091200000");
  assert.equal(typeof result["toLocaleString()"], "string");
  assert.equal(
    typeof result["Intl.DateTimeFormat().resolvedOptions().timeZone"],
    "string",
  );
  assert.doesNotMatch(JSON.stringify(result), /4242/);
});

test("search-createcolumn-string compares bare-string columns with options-object columns and returns no field value", () => {
  // #192 batch 4: whether search.createColumn takes a bare field id is what
  // the probe asks, so this stub accepts both forms and fails the formula
  // column at run time, to check the probe's reporting, not to claim either.
  const rows = [
    { email: "a@example.com", entityid: "Acme Corp", internalid: "101" },
    { email: "b@example.com", entityid: "Bolt Ltd", internalid: "102" },
  ];
  const column = (name: string, join?: string) => ({
    join,
    name,
    sort: "NONE",
    toJSON: () => ({ join, name }),
  });
  const searchModule = {
    create: ({ columns }: { columns: { name: string }[] }) => ({
      run: () => ({
        getRange: () => {
          if (columns.some((c) => c.name === "formulatext")) {
            throw nsError("INVALID_SRCH_COL", "formula missing");
          }
          return rows.map((row) => ({
            getValue: (c: { name: keyof typeof row }) => row[c.name],
          }));
        },
      }),
    }),
    createColumn: (options: unknown, join?: string) =>
      typeof options === "string"
        ? column(options, join)
        : column(
            (options as { name: string }).name,
            (options as { join?: string }).join,
          ),
    Sort: { ASC: "ASC" },
  };
  const result = runProbe("search-createcolumn-string", {
    "N/search": searchModule,
  });
  assert.deepEqual(result["createColumn('entityid')"], {
    "JSON matches options form": true,
    join: "undefined",
    name: "entityid",
    type: "object",
  });
  assert.equal(result["createColumn('email', 'salesrep') join"], "salesrep");
  assert.deepEqual(result["search: string columns vs options columns"], {
    "row counts": [2, 2],
    "values equal": true,
  });
  assert.match(
    String(result["search: createColumn('formulatext')"]),
    /^THROWS: INVALID_SRCH_COL/,
  );
  assert.doesNotMatch(JSON.stringify(result), /Acme|example\.com|10[12]/);
});

test("format-parse-timezone parses one formatted instant with and without a time zone and sets the results beside the locale rendering", () => {
  // #192 batch 4: what format.parse returns for a time zone is what the probe
  // asks, so this stub shifts by a made-up offset per zone to check the
  // probe's arithmetic and reporting, not to claim a shift.
  const noon = Date.UTC(2012, 11, 21, 12);
  const offsets: Record<string, number> = { "America/New_York": -5 };
  const parsed: Record<string, unknown>[] = [];
  const formatModule = {
    format: ({ value, timezone }: { value: Date; timezone?: string }) =>
      `${timezone ?? "user"} ${value.getTime()}`,
    parse: (options: { timezone?: string; type: string; value: string }) => {
      parsed.push(options);
      if (options.type === "datetimetz" && !options.timezone) {
        return options.value;
      }
      const hours = offsets[options.timezone ?? ""] ?? 0;
      return new Date(noon - hours * 3600000);
    },
    Timezone: {
      AMERICA_LOS_ANGELES: "America/Los_Angeles",
      AMERICA_NEW_YORK: "America/New_York",
    },
    Type: { DATETIME: "datetime", DATETIMETZ: "datetimetz" },
  };
  const result = runProbe("format-parse-timezone", {
    "N/format": formatModule,
    "N/runtime": {
      getCurrentUser: () => ({
        getPreference: () => "America/New_York",
        id: 4242,
      }),
    },
  });
  assert.equal(result.input, `America/New_York ${noon}`);
  assert.ok(parsed.every((options) => options.value === result.input));
  const ny = result["parse DATETIME, timezone AMERICA_NEW_YORK"] as Result;
  assert.equal(ny["hours after 12:00 UTC"], 5);
  assert.equal(ny.toISOString, "2012-12-21T17:00:00.000Z");
  assert.equal(
    ny["format.format, same timezone"],
    `America/New_York ${noon + 5 * 3600000}`,
  );
  assert.equal(typeof ny["toLocaleString()"], "string");
  const plain = result["parse DATETIME, no timezone"] as Result;
  assert.equal(plain["hours after 12:00 UTC"], 0);
  assert.deepEqual(result["parse DATETIMETZ, no timezone"], {
    "returned the input": true,
    "returned type": "string",
  });
  assert.equal(result["runtime user preference TIMEZONE"], "America/New_York");
  assert.doesNotMatch(JSON.stringify(result), /4242/);
});

test("record-type-members reports record.Type.SCRIPT and every record.Type member with its value", () => {
  // #192 batch 4: whether record.Type.SCRIPT exists is what the probe asks,
  // so the stubs give one of each outcome.
  const present = runProbe("record-type-members", {
    "N/record": { Type: { CUSTOMER: "customer", SCRIPT: "script" } },
  });
  assert.equal(present["typeof record.Type.SCRIPT"], "string");
  assert.equal(present["record.Type.SCRIPT"], "script");
  assert.equal(present["record.Type member count"], 2);
  assert.equal(
    JSON.stringify(present["record.Type"]),
    '{"CUSTOMER":"customer","SCRIPT":"script"}',
  );
  const absent = runProbe("record-type-members", {
    "N/record": { Type: { CUSTOMER: "customer" } },
  });
  assert.equal(absent["typeof record.Type.SCRIPT"], "undefined");
  assert.equal(absent["record.Type.SCRIPT"], "undefined");
});

test("file-create-name-traversal reports each name's save, folder and path, deletes every file it saved and returns no id", () => {
  // #192 second review: whether file.create honours a path in `name` is what
  // the probe asks (C-047), so the stub gives one of each outcome: it keeps a
  // name with "/" as given, throws on "\", and puts a leading "../" one level up.
  const prefix = "ssv-run-";
  const scratch = "SuiteScripts/runner-folder/scratch/";
  const files = new Map<
    number,
    { name: string; path: string; folder: number }
  >();
  const deleted: number[] = [];
  let next = 9001;
  const fileModule = {
    create({ name, folder }: { name: string; folder: number }) {
      return {
        save() {
          if (name.includes("\\"))
            throw nsError("INVALID_NAME", `Bad name ${name}`);
          const up = name.startsWith("../");
          const absolute = name.startsWith("/SuiteScripts/");
          const base = up ? name.slice(3) : absolute ? name.slice(14) : name;
          const dir = up
            ? "SuiteScripts/runner-folder/"
            : absolute
              ? "SuiteScripts/"
              : scratch;
          const id = next++;
          files.set(id, {
            folder: up || absolute ? 77 : folder,
            name: base,
            path: dir + base,
          });
          return id;
        },
      };
    },
    delete({ id }: { id: number }) {
      deleted.push(id);
    },
    load({ id }: { id: number | string }) {
      const entry =
        typeof id === "number"
          ? files.get(id)
          : [...files.entries()].find(([, f]) => f.path === id);
      if (!entry)
        throw nsError("RCRD_DSNT_EXIST", "That record does not exist.");
      return Array.isArray(entry)
        ? { id: entry[0], ...entry[1] }
        : { id, ...entry };
    },
    Type: { PLAINTEXT: "PLAINTEXT" },
  };
  const result = runProbe(
    "file-create-name-traversal",
    { "N/file": fileModule },
    { scratch: { folderId: 55, prefix, recordType: "customrecord_x" } },
  );
  const json = JSON.stringify(result);
  assert.doesNotMatch(json, /900\d|runner-folder|ssv-run-/);
  const control = result.control as Result;
  assert.equal(control.save, "saved");
  assert.equal(control.folder, "same");
  assert.equal(control.savedPath, "<scratch>/<prefix>control.txt");
  assert.match(
    String((result["..\\ after the prefix"] as Result).save),
    /^THROWS: INVALID_NAME: Bad name <prefix>\.\.\\up\.txt$/,
  );
  const lead = result["leading ../"] as Result;
  assert.equal(lead.folder, "different");
  assert.equal(lead.savedPath, "<runner folder>/<prefix>lead.txt");
  assert.deepEqual(lead.loadByPath, {
    "<runner folder>/<prefix>lead.txt": "found the saved file",
    "<scratch>/../<prefix>lead.txt":
      "THROWS: RCRD_DSNT_EXIST: That record does not exist.",
  });
  const absolute = result["absolute /SuiteScripts/"] as Result;
  assert.equal(absolute.folder, "different");
  assert.equal(
    (absolute.loadByPath as Result)["SuiteScripts/<prefix>abs.txt"],
    "found the saved file",
  );
  assert.deepEqual(result.cleanup, { deleted: 5, failed: [] });
  assert.deepEqual(deleted.sort(), [...files.keys()].sort());
});

test("server-globals-browser-node reads the same names in both script types", () => {
  const names = (slug: string) => {
    const result = runProbe(slug, {}, {}, { fetch: () => 0, process: {} });
    assert.equal(result["control that must not exist"], "undefined");
    const missing = result.missing as string[];
    assert.ok(missing.includes("document"));
    assert.ok(!missing.includes("fetch") && !missing.includes("process"));
    return [
      ...Object.keys(result.browser as object),
      ...Object.keys(result.node as object),
    ];
  };
  const restlet = names("server-globals-browser-node");
  assert.deepEqual(names("server-globals-browser-node-suitelet"), restlet);
});

test("noUnavailableServerGlobals reports exactly the names both script types were recorded as missing", () => {
  const rule = readFileSync(
    fileURLToPath(
      new URL("../src/rules/noUnavailableServerGlobals.ts", import.meta.url),
    ),
    "utf8",
  );
  const reported = [...rule.matchAll(/^\s*\["(\w+)", "/gm)].map((m) => m[1]);
  for (const slug of [
    "server-globals-browser-node",
    "server-globals-browser-node-suitelet",
  ]) {
    const recorded = JSON.parse(
      readFileSync(join(probesDir, `${slug}.expect.json`), "utf8"),
    );
    assert.deepEqual(reported.sort(), recorded.missing.sort(), slug);
  }
});

/**
 * Checks the verdicts log-title-length gives. Cutting to 99 characters is what
 * the sandbox does; the other `store` outcomes are hypothetical, not platform
 * behavior. The log stores what `store` makes of each
 * title (`undefined` drops the row) and shows rows from read `visibleFrom` on.
 * The clock is a stub, so the probe's waits take no time.
 */
function runLogTitles(
  store: (title: unknown) => string | null | undefined,
  visibleFrom = 1,
) {
  const rows: Record<string, unknown>[] = [];
  let reads = 0;
  let clock = 1_000_000;
  const write =
    (type: string) =>
    (first: { details: string; title?: unknown } | string, second?: string) => {
      // As the sandbox stores a call with no title key (log-title-length.md).
      if (typeof first !== "string" && !("title" in first)) {
        rows.push({ detail: null, t: type, title: JSON.stringify(first) });
        return;
      }
      const sent = typeof first === "string" ? first : first.title;
      const title = store(sent);
      if (title === undefined) return;
      const detail = typeof first === "string" ? second : first.details;
      rows.push({ detail, t: type, title });
    };
  const result = runProbe(
    "log-title-length",
    {
      "N/log": {
        audit: write("AUDIT"),
        debug: write("DEBUG"),
        error: write("ERROR"),
      },
      "N/query": {
        runSuiteQL: () => {
          reads += 1;
          return { asMappedResults: () => (reads >= visibleFrom ? rows : []) };
        },
      },
    },
    {},
    {
      Date: {
        now: () => {
          clock += 100;
          return clock;
        },
      },
    },
  );
  type Batch = { cases: Record<string, { verdict: string }> };
  return (batch: string, id: string) =>
    (result[batch] as Batch).cases[id]?.verdict;
}

test("log-title-length tells a kept, a cut and a dropped title apart", () => {
  const untitled = (sent: unknown) =>
    typeof sent === "string" && sent ? sent : "Untitled";
  const kept = runLogTitles(untitled);
  assert.equal(kept("boundary", "99 characters"), "kept whole");
  assert.equal(kept("very long", "5000 characters"), "kept whole");
  assert.equal(kept("call forms", "null title"), "stored");
  assert.equal(kept("call forms", "no title"), "stored");

  const cut = runLogTitles((sent) => untitled(sent).slice(0, 99));
  assert.equal(cut("boundary", "99 characters"), "kept whole");
  assert.equal(cut("boundary", "100 characters"), "cut off at 99");
  assert.equal(
    cut("call forms", "positional, 300 characters"),
    "cut off at 99",
  );

  const dropped = runLogTitles((sent) =>
    untitled(sent).length > 99 ? undefined : untitled(sent),
  );
  assert.equal(dropped("boundary", "99 characters"), "kept whole");
  assert.match(
    String(dropped("boundary", "100 characters")),
    /^not stored, though the call returned/,
  );
});

test("log-title-length reports a thrown call as refused and an unreadable log as inconclusive", () => {
  const refused = runLogTitles((sent) => {
    if (String(sent).length > 99) throw nsError("SSS_TOO_LONG", "too long");
    return String(sent);
  });
  assert.equal(
    refused("boundary", "100 characters"),
    "refused: the call threw",
  );

  const late = runLogTitles((sent) => String(sent), 3);
  assert.equal(late("boundary", "100 characters"), "kept whole");

  const never = runLogTitles((sent) => String(sent), Number.POSITIVE_INFINITY);
  assert.match(String(never("boundary", "100 characters")), /^inconclusive/);
});

/**
 * `N/file` and `require` stubs over the same made-up File Cabinet: a saved
 * module is evaluated once per module id, as RequireJS does. `single` says what
 * the single-name form does with a module that is not loaded yet.
 */
function stubLoader({
  amd = true,
  js = "same",
  single = "load",
}: {
  amd?: boolean;
  js?: "own instance" | "refused" | "same";
  single?: "load" | "refused";
} = {}) {
  const files = new Map<string, string>();
  const loaded = new Map<string, unknown>();
  const missing = (id: string) =>
    nsError("MODULE_DOES_NOT_EXIST", `Module does not exist: ${id}`);
  const load = (name: string, from: string): unknown => {
    const id = name.startsWith("./") ? `${from}${name.slice(1)}` : name;
    if (js === "refused" && id.endsWith(".js")) throw missing(id);
    const path = id.replace(/\.js$/, "");
    const key = js === "own instance" ? id : path;
    if (loaded.has(key)) return loaded.get(key);
    const code = files.get(`${path}.js`);
    if (code === undefined) throw missing(id);
    const define = Object.assign(
      (deps: string[], factory: (...args: unknown[]) => unknown) => {
        const args = deps.map((dep) =>
          dep === "require" ? requireFrom("/scratch") : load(dep, "/scratch"),
        );
        loaded.set(key, factory(...args));
      },
      amd ? { amd: {} } : {},
    );
    runInNewContext(`(define, globalThis) => {${code}}`)(define, shared);
    return loaded.get(key);
  };
  const shared: Record<string, unknown> = {};
  const requireFrom =
    (from: string) =>
    (name: string | string[], callback?: (m: unknown) => void) => {
      if (Array.isArray(name)) {
        callback?.(load(name[0] ?? "", from));
        return undefined;
      }
      const key = name.replace(/\.js$/, "").replace(/^\./, from);
      if (single === "refused" && !loaded.has(key))
        throw nsError("notloaded", "Module has not been loaded yet");
      return load(name, from);
    };
  const file = {
    create: ({ contents, name }: { contents: string; name: string }) => ({
      save: () => {
        files.set(`/scratch/${name}`, contents);
        return `/scratch/${name}`;
      },
    }),
    load: ({ id }: { id: string }) => ({
      path: id.slice(1),
      url: `/core/media/media.nl?id=${id}&c=ACCOUNT`,
    }),
    Type: { JAVASCRIPT: "JAVASCRIPT", PLAINTEXT: "PLAINTEXT" },
  };
  return { modules: { "N/file": file, require: requireFrom("/scratch") } };
}

type Compared = {
  calls: Record<string, string>;
  "same instance": boolean | string;
};

test("require-single-name tells one instance, two instances and a refusal apart", () => {
  const run = (options: Parameters<typeof stubLoader>[0]) =>
    runProbe(
      "require-single-name",
      stubLoader(options).modules,
      scratchContext,
    ) as Record<string, Compared>;
  const cases = (result: Record<string, Compared>) =>
    Object.entries(result).filter(
      ([key]) => key !== "engine" && !key.startsWith("missing"),
    );
  const same = run({});
  assert.equal(cases(same).length, 6);
  for (const [key, value] of cases(same)) {
    assert.equal(value["same instance"], true, key);
  }
  assert.match(
    JSON.stringify(same["missing module, both names (control)"]),
    /with \.js":"THROWS: MODULE_DOES_NOT_EXIST.*without \.js":"THROWS/,
  );
  for (const [key, value] of cases(run({ js: "own instance" }))) {
    assert.equal(value["same instance"], false, key);
  }
  for (const [key, value] of cases(run({ js: "refused" }))) {
    assert.match(
      `${JSON.stringify(value)}`,
      /THROWS: MODULE_DOES_NOT_EXIST/,
      key,
    );
  }
  const cold = run({ single: "refused" });
  assert.match(
    cold["cold: with .js, then without"]?.calls["require(path.js)"] ?? "",
    /^THROWS: notloaded/,
  );
  assert.equal(
    cold["after require([path], callback)"]?.["same instance"],
    true,
  );
  assert.doesNotMatch(JSON.stringify(cold), /ssv-run-/);
});

test("umd-define-amd reports which UMD branch ran, or that neither did", () => {
  const run = (amd: boolean) =>
    runProbe("umd-define-amd", stubLoader({ amd }).modules, scratchContext);
  const yes = run(true);
  assert.deepEqual(yes["UMD wrapper, AMD first"], { branch: "AMD" });
  assert.deepEqual(yes["UMD wrapper, CommonJS first"], { branch: "AMD" });
  assert.equal(
    (yes["library, at its top level"] as Result)["define.amd is truthy"],
    true,
  );
  const no = run(false);
  assert.match(
    String(no["UMD wrapper, AMD first"]),
    /THROWS: Error: neither AMD nor CommonJS/,
  );
  assert.equal(
    (no["probe, while loading"] as Result)["define.amd is truthy"],
    false,
  );
});

test("error-string-forms reports each string form by shape, never its text", () => {
  const platformError = () => {
    const e = nsError("INVALID_RCRD_TYPE", "secret text");
    e.toString = () =>
      JSON.stringify({ name: e.name, stack: ["at /SuiteScripts/x.js"] });
    return e;
  };
  const fail = () => {
    throw platformError();
  };
  const result = runProbe("error-string-forms", {
    "N/error": { create: platformError },
    "N/query": { runSuiteQL: fail },
    "N/search": { create: () => ({}) },
  });
  assert.equal(
    result["platform error from search.create"],
    "nothing was thrown",
  );
  for (const key of ["platform error from query.runSuiteQL", "error.create"]) {
    const forms = Object.entries(result[key] as Result).filter(
      ([form]) => form !== "name",
    );
    assert.equal(forms.length, 4);
    for (const [form, value] of forms) {
      assert.equal((value as Result)["has a stack"], true, form);
    }
  }
  const native = (result["new Error"] as Record<string, Result>)["String(e)"];
  assert.equal(native?.["has a stack"], false);
  assert.doesNotMatch(JSON.stringify(result), /secret text|SuiteScripts/);
});

/** Runs log-blank-title against a log that stores each call as `store` says. */
function runBlankTitles(
  store: (args: unknown[], method: string) => Result | undefined,
  readable = true,
) {
  const rows: Result[] = [];
  let clock = 1_000_000;
  const write =
    (method: string) =>
    (...args: unknown[]) => {
      const row = store(args, method);
      if (row) rows.push({ t: method.toUpperCase(), ...row });
    };
  return runProbe(
    "log-blank-title",
    {
      "N/log": Object.fromEntries(
        ["audit", "debug", "error", "emergency"].map((m) => [m, write(m)]),
      ),
      "N/query": {
        runSuiteQL: ({ query }: { query: string }) => ({
          asMappedResults: () => {
            const like = /LIKE '%(.*?)%'/.exec(query)?.[1] ?? "";
            return readable
              ? rows.filter((row) =>
                  `${row.detail} ${row.title}`.includes(like),
                )
              : [];
          },
        }),
      },
    },
    {},
    {
      Date: {
        now: () => {
          clock += 100;
          return clock;
        },
      },
    },
  ) as Record<
    string,
    { cases: Record<string, unknown>; rowsWithoutCase: unknown[] }
  >;
}

test("log-blank-title reports what each method and form stored, dropped or refused", () => {
  const untitled = (args: unknown[]) => {
    const [first] = args;
    if (first && typeof first === "object") {
      return "title" in first
        ? {
            detail: (first as Result).details,
            title: (first as Result).title || "Untitled",
          }
        : { detail: null, title: JSON.stringify(first) };
    }
    return { detail: args[1], title: first || "Untitled" };
  };
  const stored = runBlankTitles(untitled);
  for (const method of ["audit", "debug", "error", "emergency"]) {
    const batch = stored[method];
    assert.ok(batch, method);
    const { cases, rowsWithoutCase } = batch;
    assert.equal(Object.keys(cases).length, 10, method);
    assert.deepEqual(rowsWithoutCase, []);
    assert.deepEqual(cases["positional, null title"], [
      { details: "as sent", title: "Untitled", type: method.toUpperCase() },
    ]);
    assert.match(JSON.stringify(cases["options, no title"]), /"empty"/);
  }

  const mixed = runBlankTitles((args, method) => {
    if (method === "debug") throw nsError("SSS_MISSING", "title");
    if (args[0] === null) return undefined;
    if (args[0] === "")
      return { detail: String(args[1]).replace(/case.*/, ""), title: "x" };
    return untitled(args);
  });
  assert.match(
    String(mixed.debug?.cases["positional, null title"]),
    /^refused: THROWS: SSS_MISSING/,
  );
  assert.match(
    String(mixed.audit?.cases["positional, null title"]),
    /^not stored/,
  );
  assert.equal(mixed.audit?.rowsWithoutCase.length, 1);

  const unread = runBlankTitles(untitled, false);
  assert.match(
    String(unread.audit?.cases["options, empty title"]),
    /^inconclusive/,
  );
});

test("url-resolve-internal-pages prints paths and parameter names, never a host, an account or an id", () => {
  const { modules } = stubLoader();
  const result = runProbe(
    "url-resolve-internal-pages",
    {
      ...modules,
      "N/query": {
        runSuiteQL: () => ({ asMappedResults: () => [{ id: 98765 }] }),
      },
      "N/url": {
        resolveRecord: (o: { recordId: unknown; recordType: string }) => {
          if (o.recordType === "scriptrecord")
            throw nsError("SSS_INVALID", `no record 98765 of that type`);
          if (o.recordType === "folder") return "";
          return `/app/x/${o.recordType}.nl?id=${o.recordId}&compid=ACCOUNT`;
        },
        resolveScript: () =>
          "https://account.example/app/site/hosting/scriptlet.nl?script=98765&deploy=1",
      },
    },
    {
      scratch: {
        ...scratchContext.scratch,
        recordType: "customrecord_x_sc",
      },
    },
  );
  assert.deepEqual(result["resolveRecord: suitelet"], {
    host: "not included",
    id: "the id asked for",
    parameters: ["compid", "id"],
    path: "/app/x/suitelet.nl",
  });
  assert.equal(
    result["resolveRecord: scriptrecord"],
    "THROWS: SSS_INVALID: no record <N> of that type",
  );
  assert.equal(result["resolveRecord: folder"], "an empty string");
  assert.doesNotMatch(
    JSON.stringify(result),
    /98765|ACCOUNT|account\.example|ssv-run-/,
  );
});

test("https-post-put-delete-headers reports ours, another value, an absent header and a refusal", () => {
  const sent: Array<{ body?: string; url: string }> = [];
  const send = (request: {
    body?: string;
    headers: Record<string, string>;
    url: string;
  }) => {
    sent.push(request);
    if (request.headers["Transfer-Encoding"])
      throw nsError("SSS_INVALID_HEADER", "refused");
    if (request.headers["Content-Length"])
      return { body: "<p>rate limited</p>", code: 429 };
    const { Connection, Host, ...rest } = request.headers;
    return {
      body: JSON.stringify({
        headers: { ...rest, ...(Host ? { host: "a.real.host" } : {}) },
      }),
      code: 200,
    };
  };
  for (const method of ["post", "put", "delete"]) {
    sent.length = 0;
    const result = runProbe(
      "https-post-put-delete-headers",
      { "N/https": { [method]: send } },
      {},
      {},
      { method },
    ) as Record<string, Result>;
    assert.equal(sent.length, 4);
    assert.ok(sent.every(({ url }) => url.endsWith(`/${method}`)));
    assert.equal(sent[0]?.body === undefined, method === "delete");
    assert.deepEqual(result["Connection, Trailer, Upgrade, Via"]?.received, {
      Connection: "absent",
      Trailer: "ours",
      Upgrade: "ours",
      Via: "ours",
      "X-Ssv-Control": "ours",
    });
    assert.deepEqual(result.Host?.received, {
      Host: "another value, 11 characters",
      "X-Ssv-Control": "ours",
    });
    assert.match(String(result["Content-Length"]?.body), /^no headers/);
    assert.match(String(result["Transfer-Encoding"]?.threw), /^SSS_INVALID/);
  }
});

const stubFormat = {
  format: ({ value }: { value: Date }) => value.toISOString(),
  parse: ({ value }: { value: string }) => new Date(value),
  Type: { DATE: "date", DATETIME: "datetime" },
};

test("lookup-fields-transaction-columns asks one column at a time and prints no value or id", () => {
  const made = new Date("2026-01-02T03:04:05Z");
  const values: Result = { createddate: made, subtotal: 777.5, trandate: made };
  const asked: string[] = [];
  const answers: Result = {
    createddate: undefined,
    datecreated: made.toISOString(),
    shipzip: "99999",
    subtotal: "-777.50",
    trandate: made.toISOString(),
  };
  const result = runProbe("lookup-fields-transaction-columns", {
    "N/format": stubFormat,
    "N/query": {
      runSuiteQL: ({ params }: { params: string[] }) => {
        if (params[0] === "PurchOrd") throw nsError("INVALID", "row 87654");
        return {
          asMappedResults: () =>
            params[0] === "Build" ? [] : [{ id: 87654 }, { id: 87655 }],
        };
      },
    },
    "N/record": {
      load: ({ type }: { type: string }) => {
        if (type === "invoice") throw nsError("NO_PERMISSION", "refused");
        return {
          getFields: () => Object.keys(values),
          getSubrecord: () => ({ getValue: () => "99999" }),
          getValue: ({ fieldId }: { fieldId: string }) => values[fieldId],
        };
      },
    },
    "N/search": {
      lookupFields: ({ columns }: { columns: string[] }) => {
        asked.push(columns.join("+"));
        const bad = columns.find((c) => !(c in answers));
        if (bad) throw nsError("SSS_INVALID_SRCH_COL", `invalid ${bad}`);
        return Object.fromEntries(
          columns
            .filter((c) => answers[c] !== undefined)
            .map((c) => [c, answers[c]]),
        );
      },
    },
  }) as Record<string, Record<string, Record<string, unknown>>>;
  const first = result.salesorder?.["record 1"] ?? {};
  const compared = (column: string) => (first[column] as Result)?.compared;
  assert.equal(compared("trandate"), "equal");
  assert.equal(compared("subtotal"), "equal, sign reversed");
  assert.equal(compared("datecreated"), "equal");
  assert.equal(compared("shipzip"), "equal");
  assert.equal(first.createddate, "returned, without the column");
  assert.match(String(first.buildable), /^THROWS: SSS_INVALID_SRCH_COL/);
  assert.match(
    String(first["trandate and the made-up column in one call"]),
    /^THROWS/,
  );
  assert.match(
    String(result.salesorder?.["record 2"]?.buildable),
    /refused on an earlier record/,
  );
  assert.equal(asked.filter((c) => c === "buildable").length, 1);
  assert.equal(result.assemblybuild?.records, 0);
  assert.equal(result.purchaseorder?.records, "THROWS: INVALID: row <N>");
  assert.match(String(result.invoice?.["record 1"]), /^record.load THROWS/);
  assert.doesNotMatch(JSON.stringify(result), /8765|99999|777|2026-01/);
});

/**
 * Runs submit-fields-transaction-body against one made-up estimate. `submit`
 * says what submitFields does with each value it is given.
 */
function runSubmitFields(options: {
  afterCreate?: () => void;
  create?: () => void;
  emailStaysOn?: boolean;
  remove?: () => void;
  submit?: (values: Result, stored: Result, options: Result) => void;
}) {
  let stored: Result | undefined;
  const log: string[] = [];
  const makeRecord = (values: Result, creating: boolean) => {
    const rec: Record<string, unknown> = {
      commitLine: () => rec,
      getField: () => ({
        getSelectOptions: () => [{ value: "" }, { value: "55555" }],
      }),
      getValue: ({ fieldId }: { fieldId: string }) =>
        fieldId === "tobeemailed" && options.emailStaysOn
          ? true
          : values[fieldId],
      save: () => {
        if (creating) options.create?.();
        log.push(creating ? "create" : "save");
        stored = { ...values };
        if (creating) options.afterCreate?.();
        return 44444;
      },
      selectNewLine: () => rec,
      setCurrentSublistValue: () => rec,
      setValue: ({ fieldId, value }: { fieldId: string; value: unknown }) => {
        values[fieldId] = value;
        return rec;
      },
    };
    return rec;
  };
  const result = runProbe(
    "submit-fields-transaction-body",
    {
      "N/format": stubFormat,
      "N/query": {
        runSuiteQL: ({ query }: { query: string }) => ({
          asMappedResults: () =>
            /FROM transaction/.test(query)
              ? stored
                ? [{ id: 44444 }]
                : []
              : [{ id: 33333 }],
        }),
      },
      "N/record": {
        create: () => makeRecord({}, true),
        delete: ({ id }: { id: number }) => {
          log.push(`delete ${id}`);
          options.remove?.();
          stored = undefined;
        },
        load: () => makeRecord({ ...stored }, false),
        submitFields: ({
          options: given = {},
          values,
        }: {
          options?: Result;
          values: Result;
        }) => {
          if (!stored) throw nsError("RCRD_DSNT_EXIST", "missing");
          (options.submit ?? ((v, s) => Object.assign(s, v)))(
            values,
            stored,
            given,
          );
          return 44444;
        },
      },
      "N/search": { lookupFields: () => ({ stage: "CUSTOMER" }) },
    },
    scratchContext,
    { Date },
  ) as Record<string, Result>;
  assert.doesNotMatch(JSON.stringify(result), /[345]{5}|ssv-run-/);
  return { log, result };
}

const TRANDATE = "submitFields trandate, a Date";
const SHIPPING = "submitFields shippingcost";

test("submit-fields-transaction-body tells saved, ignored and refused fields apart, and deletes the estimate", () => {
  const saved = runSubmitFields({
    submit: (values, stored) => {
      const { trandate, ...rest } = values;
      Object.assign(stored, rest);
      if (trandate) stored.trandate = new Date(trandate as string);
    },
  });
  assert.match(String(saved.result[TRANDATE]?.trandate), /^saved: /);
  assert.equal(saved.result[SHIPPING]?.shippingcost, "saved: 1 to 2");
  assert.equal(saved.result["customer after"], "unchanged");
  assert.equal(saved.result["leftover estimates after"], 0);
  assert.deepEqual(saved.log, ["create", "save", "delete 44444"]);

  const ignored = runSubmitFields({
    submit: (values, stored) => {
      if (values.memo) stored.memo = values.memo;
      if (values.shippingcost) stored.shippingcost = 9;
    },
  });
  assert.match(String(ignored.result[TRANDATE]?.trandate), /^not saved: /);
  assert.match(
    String(ignored.result[SHIPPING]?.shippingcost),
    /^changed, but not as asked: 1 to 9/,
  );

  const refused = runSubmitFields({
    submit: (_values, _stored, given) => {
      throw nsError(
        given.ignoreMandatoryFields ? "INVALID_FLD" : "USER_ERROR",
        "custbody_private 44444",
      );
    },
  });
  assert.equal(
    refused.result[TRANDATE]?.call,
    "THROWS: USER_ERROR: <custom> <N>",
  );
  assert.match(
    String(refused.result[TRANDATE]?.["call with ignoreMandatoryFields"]),
    /INVALID_FLD/,
  );
  assert.equal(refused.log.at(-1), "delete 44444");
});

test("submit-fields-transaction-body saves nothing it cannot keep quiet or create, and says when the delete failed", () => {
  const loud = runSubmitFields({ emailStaysOn: true });
  assert.deepEqual(loud.log, []);
  assert.match(
    JSON.stringify(loud.result["refused attempts to create"]),
    /tobeemailed stayed on/,
  );
  assert.match(String(loud.result["estimate created"]), /^no, so no case ran/);

  const uncreated = runSubmitFields({
    create: () => {
      throw nsError("USER_ERROR", "Please enter value(s) for: X");
    },
  });
  assert.deepEqual(uncreated.log, []);

  const halfSaved = runSubmitFields({
    afterCreate: () => {
      throw nsError("UNEXPECTED_ERROR", "an afterSubmit script failed");
    },
  });
  assert.equal(
    halfSaved.result["estimate created"],
    "yes, though the save threw",
  );
  assert.equal(halfSaved.log.filter((step) => step === "create").length, 1);
  assert.equal(halfSaved.log.at(-1), "delete 44444");

  const stuck = runSubmitFields({
    remove: () => {
      throw nsError("CANT_DELETE", "no");
    },
  });
  assert.match(
    String(stuck.result["estimate deleted"]),
    /^NO, delete by hand .*CANT_DELETE/,
  );
  assert.equal(stuck.result["leftover estimates after"], 1);
});

const LOCALE_METHODS = [
  "toLocaleDateString",
  "toLocaleTimeString",
  "toLocaleString",
] as const;

/** Runs format-parse-locale-methods with a `format.parse` of the caller's choice. */
function runParseLocale(parse: (text: string) => unknown) {
  const calls: Record<string, Result[]> = { format: [], parse: [] };
  const result = runProbe("format-parse-locale-methods", {
    "N/format": {
      format: (options: Result) => {
        calls.format?.push(options);
        return (options.value as Date).toISOString();
      },
      parse: (options: Result) => {
        calls.parse?.push(options);
        return parse(String(options.value));
      },
      Timezone: {
        AMERICA_NEW_YORK: "America/New_York",
        ASIA_TOKYO: "Asia/Tokyo",
      },
      Type: { DATE: "date", DATETIME: "datetime", DATETIMETZ: "datetimetz" },
    },
    "N/runtime": {
      getCurrentUser: () => ({
        getPreference: ({ name }: { name: string }) => {
          if (name === "LANGUAGE") throw nsError("NO_PREFERENCE", name);
          return "America/New_York";
        },
        id: 4242,
      }),
    },
  }) as Record<string, Record<string, unknown>>;
  assert.doesNotMatch(JSON.stringify(result), /4242/);
  return { calls, result };
}

test("format-parse-locale-methods sets each method of a parsed Date beside a plain Date, the server's zone and the parsed zone", () => {
  const { calls, result } = runParseLocale((text) => new Date(text));
  const instant = new Date(Date.UTC(2012, 11, 21, 6, 30));
  const cases = Object.keys(result).filter((key) => /^DATE/.test(key));
  assert.equal(cases.length, 9);
  for (const key of cases) {
    const zone = /, timezone (\S+)/.exec(key)?.[1] ?? "UTC";
    assert.equal(result[key]?.["the instant that was formatted"], true, key);
    assert.deepEqual(result[key]?.["own locale methods"], [], key);
    for (const method of LOCALE_METHODS) {
      const said = result[key]?.[method] as Result;
      assert.equal(said["no arguments"], instant[method](), key);
      assert.equal(said["same as a plain Date"], true, key);
      assert.equal(
        said["same with the server's locale and zone named"],
        true,
        key,
      );
      assert.equal(
        said[`timeZone ${zone}`],
        instant[method](String(result["server locale"]), { timeZone: zone }),
        key,
      );
    }
  }
  assert.ok(result["plain Date (control)"]?.toLocaleDateString);
  // A left-out time zone is left out, not passed as undefined.
  for (const list of [calls.format, calls.parse]) {
    assert.equal(list?.length, 9);
    assert.equal(list?.filter((o) => Object.hasOwn(o, "timezone")).length, 6);
    assert.ok(!list?.some((o) => "timezone" in o && !o.timezone));
  }
  assert.equal(
    result["runtime user preference LANGUAGE"],
    "THROWS: NO_PREFERENCE: LANGUAGE",
  );
});

test("format-parse-locale-methods tells a Date that renders by its own zone, a shifted instant, text and a refusal apart", () => {
  const key = "DATETIME, timezone Asia/Tokyo";
  const own = runParseLocale((text) =>
    Object.assign(new Date(text), {
      toLocaleDateString: () => "the parsed zone's day",
    }),
  ).result[key];
  assert.deepEqual(own?.["own locale methods"], ["toLocaleDateString"]);
  const day = own?.toLocaleDateString as Result;
  assert.equal(day["no arguments"], "the parsed zone's day");
  assert.equal(day["same as a plain Date"], false);
  assert.equal(
    (own?.toLocaleTimeString as Result | undefined)?.["same as a plain Date"],
    true,
  );

  const shifted = runParseLocale(
    (text) => new Date(new Date(text).getTime() + 3600000),
  ).result[key];
  assert.equal(shifted?.["the instant that was formatted"], false);
  assert.equal(shifted?.["parsed instant"], "2012-12-21T07:30:00.000Z");

  assert.equal(
    runParseLocale((text) => text).result[key]?.["not a Date"],
    "string",
  );
  const refused = runParseLocale(() => {
    throw nsError("SSS_INVALID", "no");
  }).result;
  assert.equal(refused[key], "THROWS: SSS_INVALID: no");
  assert.ok(refused["plain Date (control)"]?.toLocaleDateString);
});

const TRANSACTION_TYPES = [
  "salesorder",
  "purchaseorder",
  "invoice",
  "estimate",
  "cashsale",
  "creditmemo",
  "returnauthorization",
  "itemfulfillment",
  "itemreceipt",
  "vendorbill",
  "customerpayment",
  "journalentry",
];
const REFUSED_COLUMNS = ["ssv_no_such_column", "subtotal", "createddate"];

/** Runs lookup-fields-transaction-types against made-up records 87651 to 87653. */
function runLookupTypes(
  options: {
    from?: string;
    ids?: number[];
    load?: (id: number) => void;
    /** What a lookup gives for a column; undefined leaves it out of the answer. */
    looked?: Result;
    /** Throws to refuse a lookup. */
    refuse?: (columns: string[]) => void;
    /** Milliseconds that pass at each look at the clock. */
    tick?: number;
    type?: string;
    values?: Result;
  } = {},
) {
  let now = 0;
  class Clock extends Date {
    static override now() {
      now += options.tick ?? 0;
      return now;
    }
  }
  const asked: string[][] = [];
  const codes: string[] = [];
  const refuse =
    options.refuse ??
    ((columns: string[]) => {
      const bad = columns.find((column) => REFUSED_COLUMNS.includes(column));
      if (bad) {
        throw nsError(
          "SSS_INVALID_SRCH_COL",
          `An nlobjSearchColumn contains an invalid column, or is not in proper syntax: ${bad}.`,
        );
      }
    });
  const values = options.values ?? {};
  const result = runProbe(
    "lookup-fields-transaction-types",
    {
      "N/format": stubFormat,
      "N/query": {
        runSuiteQL: ({ params }: { params: string[] }) => {
          codes.push(String(params[0]));
          return {
            asMappedResults: () =>
              (options.ids ?? [87651, 87652, 87653]).map((id) => ({ id })),
          };
        },
      },
      "N/record": {
        load: ({ id }: { id: number }) => {
          options.load?.(id);
          return {
            getFields: () => Object.keys(values),
            getValue: ({ fieldId }: { fieldId: string }) => values[fieldId],
          };
        },
      },
      "N/search": {
        lookupFields: ({ columns }: { columns: string[] }) => {
          asked.push([...columns]);
          refuse(columns);
          const looked = options.looked ?? {};
          return Object.fromEntries(
            columns
              .filter((c) => !(c in looked) || looked[c] !== undefined)
              .map((c) => [c, looked[c] ?? ""]),
          );
        },
      },
    },
    {},
    { Date: Clock },
    { from: options.from ?? "0", type: options.type ?? "salesorder" },
  ) as Record<string, unknown> & {
    accepted: string[];
    compared: Record<string, string[]>;
    loaded: Record<string, string>;
    refused: Record<string, string[]>;
  };
  assert.doesNotMatch(JSON.stringify(result), /8765|SECRET/);
  const verdict = (column: string) =>
    Object.entries(result.compared).find(([, names]) =>
      names.includes(column),
    )?.[0];
  return { asked, codes, result, verdict };
}

test("lookup-fields-transaction-types drops each refused column by name, compares the rest and prints no value or id", () => {
  const made = new Date("2026-01-02T03:04:05Z");
  const { asked, result, verdict } = runLookupTypes({
    looked: {
      amount: "-20.50",
      class: undefined,
      currency: [{ text: "SECRET dollar", value: "1" }],
      datecreated: made.toISOString(),
      department: [{ text: "SECRET", value: "7" }],
      discountrate: "-5.0%",
      email: "SECRET@example",
      memo: "SECRET line one line two",
      status: [{ text: "SECRET status", value: "secretStatus" }],
      statusref: [{ text: "SECRET status", value: "secretStatus" }],
      taxrate: "9",
      tobeemailed: false,
      tobeprinted: "T",
      total: "1,020.50",
      trandate: made.toISOString(),
    },
    values: {
      amountremaining: 0,
      createddate: made,
      currency: "1",
      department: "8",
      discountrate: -5,
      location: "3",
      memo: "SECRET line one\r\nline two",
      status: "SECRET status",
      taxrate: 8,
      tobeemailed: false,
      tobeprinted: true,
      total: 1020.5,
      trandate: new Date(made.getTime() + 60 * 60000),
    },
  });
  assert.equal(result.records, 3);
  assert.equal(result["next from"], "none, all were asked");
  assert.deepEqual(Object.values(result.refused), [REFUSED_COLUMNS]);
  assert.match(
    Object.keys(result.refused)[0] ?? "",
    /^THROWS: SSS_INVALID_SRCH_COL: .*: <column>\.$/,
  );
  // Every column is settled one way, none twice.
  const settled = [...result.accepted, ...REFUSED_COLUMNS];
  assert.equal(settled.length, result["columns in all"]);
  assert.equal(new Set(settled).size, settled.length);
  assert.deepEqual(result["accepted, but not in the answer"], ["class"]);
  assert.deepEqual(result["refused columns, asked again on their own"], {
    "accepted on its own": [],
    "not asked": [],
    refused: 3,
  });
  assert.deepEqual(asked.slice(-3), [
    ["ssv_no_such_column"],
    ["subtotal"],
    ["createddate"],
  ]);
  for (const [column, expected] of Object.entries({
    amount: "different, lookup string, record number (record field total) x3",
    amountremaining: "the record has 0, the lookup is empty x3",
    balance: "no such record field, the lookup is empty x3",
    currency: "equal x3",
    datecreated: "equal (record field createddate) x3",
    department: "different, lookup array of 1, record string x3",
    discountrate: "equal x3",
    email: "no such record field, the lookup has a value x3",
    location: "only the record has a value x3",
    memo: "equal but for line breaks and spaces x3",
    status: "equal to the lookup's text x3",
    statusref: "equal to the lookup's text (record field status) x3",
    taxrate: "different, lookup string, record number x3",
    tobeemailed: "equal x3",
    tobeprinted: "equal x3",
    total: "equal x3",
    trandate: "different, -60 minutes apart x3",
  })) {
    assert.equal(verdict(column), expected, column);
  }
});

test("lookup-fields-transaction-types prints a refusal it cannot match and asks that set one column at a time", () => {
  const { result } = runLookupTypes({
    refuse: (columns) => {
      if (!columns.includes("subtotal")) return;
      throw nsError("ODD", "record 87651 of custbody_SECRET refused");
    },
  });
  const unmatched = result["refusals that name no column asked for"] as Result;
  assert.equal(Object.keys(unmatched).length, 1);
  assert.match(Object.keys(unmatched)[0] ?? "", /subtotal/);
  assert.equal(
    Object.values(unmatched)[0],
    "THROWS: ODD: record <N> of <custom> refused",
  );
  assert.deepEqual(Object.values(result.refused), [["subtotal"]]);
  assert.equal(result.accepted.length, Number(result["columns in all"]) - 1);
});

test("lookup-fields-transaction-types names a column refused only beside others", () => {
  const { result } = runLookupTypes({
    refuse: (columns) => {
      if (columns.length > 1 && columns.includes("memo")) {
        throw nsError("SSS_INVALID_SRCH_COL", "not in proper syntax: memo.");
      }
    },
  });
  assert.deepEqual(result["refused columns, asked again on their own"], {
    "accepted on its own": ["memo"],
    "not asked": [],
    refused: 0,
  });
});

test("lookup-fields-transaction-types stops on time and the next run goes on from there", () => {
  const seen: string[] = [];
  let from = "0";
  let runs = 0;
  let columns = 0;
  while (/^[0-9]{1,2}$/.test(from)) {
    assert.ok(++runs < 20, "the runs do not get further");
    const { result } = runLookupTypes({ from, tick: 1500 });
    seen.push(...result.accepted, ...Object.values(result.refused).flat());
    // A run out of time for its sets still compares what it accepted.
    assert.equal(result.loaded["record 1"], "compared");
    assert.ok(!("not compared" in result.compared));
    from = String(result["next from"]);
    columns = Number(result["columns in all"]);
  }
  assert.ok(runs > 1, "the first run did not stop early");
  assert.equal(seen.length, columns);
  assert.equal(new Set(seen).size, columns);
});

test("lookup-fields-transaction-types says which records and columns it had no time for", () => {
  const { result } = runLookupTypes({ from: "60", tick: 6000 });
  assert.equal(result.loaded["record 3"], "SKIPPED: over the 22 s budget");
  const late = runLookupTypes({ tick: 2000 }).result;
  const alone = late["refused columns, asked again on their own"] as {
    "not asked": string[];
    refused: number;
  };
  assert.ok(alone["not asked"].length > 0);
  assert.equal(
    alone["not asked"].length + alone.refused,
    Object.values(late.refused).flat().length,
  );
});

test("lookup-fields-transaction-types reports no records and a refused load, and knows every type it takes", () => {
  const none = runLookupTypes({ ids: [] });
  assert.match(String(none.result.records), /^0: nothing was tested/);
  assert.equal(none.asked.length, 0);

  const refused = runLookupTypes({
    load: (id) => {
      if (id === 87652) throw nsError("NO_PERMISSION", `record ${id}`);
    },
  });
  assert.deepEqual(refused.result.loaded, {
    "record 1": "compared",
    "record 2": "THROWS: NO_PERMISSION: record <N>",
    "record 3": "compared",
  });
  assert.equal(
    refused.verdict("memo"),
    "no such record field, the lookup is empty x2",
  );

  const source = readFileSync(
    join(probesDir, "lookup-fields-transaction-types.js"),
    "utf8",
  );
  const pattern = /@param type \^\((.*)\)\$/.exec(source)?.[1];
  assert.deepEqual(pattern?.split("|"), TRANSACTION_TYPES);
  const codes = TRANSACTION_TYPES.flatMap(
    (type) => runLookupTypes({ type }).codes,
  );
  assert.equal(new Set(codes).size, TRANSACTION_TYPES.length);
  assert.ok(!codes.includes("undefined"));
});

// The five probes below have not run yet, so what their stubs do is hypothetical,
// not platform behavior: the tests check what each probe makes of an outcome.

/** Runs https-plain-http-url with a `send` of the caller's choice behind N/http and N/https. */
function runPlainHttp(
  send: (module: string, options: { body?: string; url?: string }) => unknown,
) {
  const sent: string[] = [];
  const client = (module: string) => {
    const call = (options: { body?: string; url?: string }) => {
      if (options.url === undefined) {
        throw nsError("SSS_MISSING_REQD_ARGUMENT", "options.url");
      }
      assert.deepEqual(Object.keys(options).includes("headers"), false);
      const answer = send(module, options);
      sent.push(`${module} ${options.url}`);
      return answer;
    };
    return { get: call, Method: { GET: "GET" }, post: call, request: call };
  };
  const result = runProbe("https-plain-http-url", {
    "N/http": client("http"),
    "N/https": client("https"),
  });
  return { result, sent };
}

test("https-plain-http-url tells a refused scheme from a request that was sent", () => {
  const page = { body: "<h1>Example Domain</h1>", code: 200 };
  const refused = runPlainHttp((module, { url }) => {
    if (module === "https" && url?.startsWith("http:")) {
      throw nsError("SSS_INVALID_URL", "no");
    }
    return page;
  });
  assert.deepEqual(refused.sent, [
    "https https://example.com/",
    "http http://example.com/",
  ]);
  for (const call of ["get", "post", "request"]) {
    assert.equal(
      refused.result[`https.${call}, http://`],
      "THROWS: SSS_INVALID_URL: no",
    );
  }
  assert.deepEqual(refused.result["https.get, https:// (control)"], {
    code: 200,
    "the host's page": true,
  });
  assert.equal(
    refused.result["https.get without url"],
    "THROWS: SSS_MISSING_REQD_ARGUMENT: options.url",
  );

  const accepted = runPlainHttp((_module, { body }) =>
    body ? { body: "", code: 405 } : page,
  );
  assert.equal(accepted.sent.length, 5);
  assert.deepEqual(accepted.result["https.post, http://"], {
    code: 405,
    "the host's page": false,
  });
});

/** An `N/query` stub: `refuse` throws for a column, `cell` gives the first value of a run. */
function runQueryColumns(options: {
  cell?: (column: Result) => unknown;
  count?: number;
  refuse?: (column: Result) => void;
}) {
  const make = (column: Result) => {
    options.refuse?.(column);
    return column;
  };
  return runProbe("query-column-field-and-formula", {
    "N/query": {
      create: ({ columns = [] }: { columns?: Result[] }) => {
        const q = {
          columns: columns.map(make),
          createColumn: make,
          root: { createColumn: make },
          runPaged: () => ({
            count: options.count ?? 1,
            fetch: () => ({
              data: {
                results: [{ values: [options.cell?.(q.columns[0] ?? {})] }],
              },
            }),
          }),
          toSuiteQL: () => ({ query: "SELECT 1" }),
        };
        return q;
      },
      ReturnType: { STRING: "STRING" },
      Type: {},
    },
  }) as Record<string, Result>;
}

test("query-column-field-and-formula says which of the two a column used, and returns no field value", () => {
  const result = runQueryColumns({
    cell: (column) => (column.fieldId ? 87654 : "ssv formula"),
  });
  assert.doesNotMatch(JSON.stringify(result), /87654/);
  const cases = Object.keys(result).filter((key) => key !== "engine");
  assert.equal(cases.length, 15);
  for (const key of cases) {
    assert.equal(
      (result[key]?.run as Result | undefined)?.["first value"],
      key.includes("formula alone")
        ? "the formula's constant"
        : "another value, a number",
      key,
    );
  }
  assert.deepEqual(result["Query.createColumn: both, no type"], {
    create: "accepted",
    run: { "first value": "another value, a number", "values in a row": 1 },
    SuiteQL: "SELECT 1",
    "the column holds": {
      fieldId: "id",
      formula: "'ssv formula'",
      type: "undefined",
    },
  });
  assert.equal(
    runQueryColumns({ count: 0 })["Query.createColumn: both, no type"]?.run,
    "ran, no rows",
  );
});

test("query-column-field-and-formula reports a refused column at the step that refused it", () => {
  const result = runQueryColumns({
    refuse: (column) => {
      if (column.fieldId && column.formula) throw nsError("ODD", "both");
    },
  });
  for (const [key, out] of Object.entries(result)) {
    if (key === "engine") continue;
    if (key.includes("both")) {
      assert.deepEqual(out, { create: "THROWS: ODD: both" }, key);
    } else {
      assert.equal(out.create, "accepted", key);
    }
  }
});

/** Runs serverwidget-client-script-conflict on pages whose `set` decides what an assignment does. */
function runClientScript(
  set: (page: Result, property: string, value: unknown) => void,
  query: Fn = (({ params }: { params: string[] }) => ({
    asMappedResults: () => [
      { scriptfile: params[0] === "CLIENT%" ? 87652 : 87651 },
    ],
  })) as Fn,
) {
  const page = () =>
    new Proxy({} as Result, {
      set(target, property, value) {
        set(target, String(property), value);
        return true;
      },
    });
  const result = runProbe("serverwidget-client-script-conflict", {
    "N/query": { runSuiteQL: query },
    "N/runtime": { getCurrentScript: () => ({ id: "CUSTOMSCRIPT_X" }) },
    "N/ui/serverWidget": {
      createAssistant: page,
      createForm: page,
      createList: page,
    },
  }) as Record<string, Result>;
  assert.doesNotMatch(JSON.stringify(result), /8765|999999999/);
  return result;
}

test("serverwidget-client-script-conflict tells a conflict, in either order, from a pair that is kept", () => {
  const other: Record<string, string> = {
    clientScriptFileId: "clientScriptModulePath",
    clientScriptModulePath: "clientScriptFileId",
  };
  const conflict = runClientScript((page, property, value) => {
    if (page[other[property] ?? ""] !== undefined) {
      throw nsError(
        "PROPERTY_VALUE_CONFLICT",
        "file 87652, /SuiteScripts/SECRET/a.js",
      );
    }
    page[property] = value;
  });
  const kept = runClientScript((page, property, value) => {
    page[property] = value;
  });
  const pairs = Object.keys(kept).filter((key) => key.includes(", then "));
  assert.equal(pairs.length, 3 * 2 * 2 + 2 * 2);
  for (const key of pairs) {
    const [first, second] = Object.values(conflict[key] ?? {});
    assert.equal(first, "accepted", key);
    assert.equal(
      second,
      "THROWS: PROPERTY_VALUE_CONFLICT: file <N>, <file>",
      key,
    );
    assert.equal(kept[key]?.["clientScriptFileId after"], "the value set");
    assert.equal(kept[key]?.["clientScriptModulePath after"], "the value set");
  }
  // The controls set one property only, so none of them meets the conflict.
  for (const [key, out] of Object.entries(conflict)) {
    if (key.includes("(control)")) {
      assert.doesNotMatch(JSON.stringify(out), /THROWS/, key);
    }
  }
});

test("serverwidget-client-script-conflict still runs with the made-up id when no file id can be read", () => {
  const result = runClientScript(
    (page, property, value) => {
      page[property] = value;
    },
    () => {
      throw nsError("INVALID", "no table");
    },
  );
  assert.equal(
    result["own Suitelet's file found"],
    "THROWS: INVALID: no table",
  );
  assert.equal(result["file id in the cases that name none"], "made-up id");
  assert.ok(result["Form: made-up id, then own path"]);
});

/** Runs require-options-missing, where every function of every module is `call`. */
function runMissingOptions(call: (name: string, options: Result) => unknown) {
  const calls: Array<[string, string[]]> = [];
  const module = (name: string, members: Result = {}) =>
    new Proxy(members, {
      get: (target, key) =>
        target[String(key)] ??
        ((options: Result) => {
          const fn = `${name}.${String(key)}`;
          calls.push([fn, Object.keys(options).sort()]);
          return call(fn, options);
        }),
    });
  const result = runProbe("require-options-missing", {
    "N/format": module("format", {
      Type: { CURRENCY: "currency", FLOAT: "float" },
    }),
    "N/record": module("record"),
    "N/render": module("render"),
    "N/search": module("search"),
    "N/url": module("url", { HostType: { APPLICATION: "APPLICATION" } }),
  }) as Record<string, Record<string, string>>;
  return { calls, result };
}

test("require-options-missing leaves out each option the type definitions require, one at a time", () => {
  // Without the gaps: the probe is what shows that `params` of url.format is one (C-056).
  const typings = extractTypings(false);
  const { calls, result } = runMissingOptions(() => null);
  const names = Object.keys(result).filter((key) => key !== "engine");
  const needed = (name: string): string[] | undefined => {
    const [module, fn] = name.split(".");
    const alternatives = typings[`N/${module}`]?.functions[fn ?? ""];
    return Array.isArray(alternatives) ? alternatives[0]?.[0] : undefined;
  };
  for (const name of names) {
    const required = needed(name);
    assert.ok(required?.length, `${name} has no required option`);
    assert.deepEqual(
      calls.filter(([fn]) => fn === name).map(([, options]) => options),
      [
        required,
        ...Object.keys(result[name] ?? {})
          .slice(1)
          .map((key) => required.filter((o) => key !== `without ${o}`)),
      ],
      name,
    );
    assert.deepEqual(
      Object.keys(result[name] ?? {}).sort(),
      [
        "all required options (control)",
        ...required.map((option) => `without ${option}`),
      ].sort(),
      name,
    );
  }
  // Every function of these three modules that has a required option is covered.
  for (const module of ["format", "render", "url"]) {
    for (const fn of Object.keys(typings[`N/${module}`]?.functions ?? {})) {
      const name = `${module}.${fn}`;
      if (needed(name)?.length) assert.ok(names.includes(name), name);
    }
  }
  // Nothing that writes, sends or deletes is ever called.
  assert.deepEqual(
    names.filter((name) => /^(record|search)\./.test(name)).sort(),
    ["record.load", "search.create", "search.lookupFields"],
  );
});

test("require-options-missing prints no host, account or long id, and says what was accepted", () => {
  const { result } = runMissingOptions((name) => {
    if (name === "record.load") {
      throw nsError(
        "ODD",
        "see https://1234567.app.example/x or 1234567.app.netsuite.com, id 87654",
      );
    }
    return "SECRET 1,234.50";
  });
  assert.equal(
    result["record.load"]?.["without id"],
    "THROWS: ODD: see <host>/x or <host>, id <N>",
  );
  assert.equal(
    result["url.resolveDomain"]?.["without hostType"],
    "accepted, returned a value of type string",
  );
  assert.equal(
    result["format.format"]?.["without type"],
    "accepted, returned a value of type string: SECRET 1,234.50",
  );
});

/** Runs serverwidget-client-script-conflict-real-file; `set` decides what an assignment does. */
function runRealClientScript(
  set: (page: Result, property: string, value: unknown) => void,
  save: () => number = () => 87651,
  options: { globals?: Record<string, unknown>; page?: string } = {},
) {
  let saved = 0;
  const page = () =>
    new Proxy({} as Result, {
      set(target, property, value) {
        set(target, String(property), value);
        return true;
      },
    });
  const names: Record<string, string> = {};
  const result = runProbe(
    "serverwidget-client-script-conflict-real-file",
    {
      "N/file": {
        create: ({ name }: { name: string }) => ({
          save: () => {
            const id = save() + saved++;
            names[String(id)] = `SuiteScripts/SECRET/scratch/${name}`;
            return id;
          },
        }),
        load: ({ id }: { id: number | string }) =>
          names[String(id)]
            ? { id, path: names[String(id)] }
            : { id: 87699, path: String(id) },
        Type: { JAVASCRIPT: "JAVASCRIPT" },
      },
      "N/ui/serverWidget": {
        createAssistant: page,
        createForm: page,
        createList: page,
      },
    },
    scratchContext,
    options.globals,
    { page: options.page ?? "all" },
  ) as Record<string, Result>;
  assert.doesNotMatch(JSON.stringify(result), /876\d\d|SECRET|ssv-run/);
  return result;
}

test("serverwidget-client-script-conflict-real-file tells a conflict from a pair that is kept, on each kind of page", () => {
  // Only one form of the path is accepted, so the pairs must find it.
  const accept = (property: string, value: unknown) => {
    if (
      property === "clientScriptModulePath" &&
      !/^SuiteScripts.*\.js$/.test(String(value))
    ) {
      throw nsError("MODULE_DOES_NOT_EXIST", `Module does not exist: ${value}`);
    }
  };
  const other: Record<string, string> = {
    clientScriptFileId: "clientScriptModulePath",
    clientScriptModulePath: "clientScriptFileId",
  };
  const conflict = runRealClientScript((page, property, value) => {
    accept(property, value);
    if (page[other[property] ?? ""] !== undefined) {
      throw nsError("PROPERTY_VALUE_CONFLICT", "file 87652");
    }
    page[property] = value;
  });
  const kept = runRealClientScript((page, property, value) => {
    accept(property, value);
    page[property] = value;
  });
  for (const result of [conflict, kept]) {
    assert.deepEqual(result.answered, {
      Assistant: true,
      Form: true,
      List: true,
    });
  }
  const pairs = Object.keys(kept).filter((key) => key.includes(", then "));
  assert.equal(pairs.length, 3 * 3 * 2);
  for (const key of pairs) {
    const [first, second] = Object.values(conflict[key] ?? {});
    assert.equal(first, "accepted", key);
    assert.equal(second, "THROWS: PROPERTY_VALUE_CONFLICT: file <N>", key);
    assert.equal(kept[key]?.["clientScriptFileId after"], "the value set");
    assert.equal(kept[key]?.["clientScriptModulePath after"], "the value set");
  }
});

test("serverwidget-client-script-conflict-real-file says it has no answer when neither property can be set, and uses the deployed file when none is saved", () => {
  const refused = runRealClientScript(() => {
    throw nsError("INSUFFICIENT_PERMISSION", "no");
  });
  const none = { Assistant: false, Form: false, List: false };
  assert.deepEqual(refused.answered, none);
  const unsaved = runRealClientScript(
    (page, property, value) => {
      page[property] = value;
    },
    () => {
      throw nsError("INSUFFICIENT_PERMISSION", "no upload");
    },
  );
  // The deployed library stands in for a script that could not be saved.
  assert.deepEqual(unsaved.answered, {
    Assistant: true,
    Form: true,
    List: true,
  });
  assert.match(
    String(unsaved.setup?.["client script A"]),
    /^THROWS: INSUFFICIENT_PERMISSION/,
  );
});

const MISSING_OPTION_PROBES = [
  "require-options-missing-certificates",
  "require-options-missing-more",
  "require-options-missing-workbook",
  "require-options-missing-writing",
];

/** Runs one of MISSING_OPTION_PROBES, where every function of every module is `call`. */
function runMissingOptionsOf(
  slug: string,
  call: (name: string, options: Result) => unknown = () => ({
    getExpressionFromColumn: () => ({}),
  }),
  options: { globals?: Record<string, unknown>; only?: string } = {},
) {
  const calls: Array<[string, Result]> = [];
  const module = (name: string) =>
    new Proxy({} as Result, {
      get(_target, key) {
        if (key === "TaskType") return { MERGE: "MERGE" };
        if (key === "Parser") return { fromString: () => ({}) };
        return (options: Result) => {
          const fn = `${name}.${String(key)}`;
          calls.push([fn, { ...options }]);
          return call(fn, options);
        };
      },
    });
  const result = runProbe(
    slug,
    {},
    scratchContext,
    {
      ...options.globals,
      require: ([name]: string[], ok: (m: unknown) => void) =>
        ok(module(name ?? "")),
    },
    { only: options.only ?? "all" },
  ) as Record<string, Record<string, string>>;
  const names = Object.keys(result).filter((key) => key.startsWith("N/"));
  return { calls, names, result };
}

/** What `requireOptions` reports and these probes leave out, and why (`*`: every function). */
const NOT_CALLED: Record<string, string> = {
  "N/action.execute": "changes a record",
  "N/action.executeBulk": "changes records",
  "N/auth.*": "changes the login",
  "N/certificateControl.createCertificate": "creates a credential",
  "N/certificateControl.deleteCertificate": "deletes a credential",
  "N/email.*": "sends mail",
  "N/keyControl.deleteKey": "deletes a credential",
  "N/llm.chat": "calls the service",
  "N/llm.chatStreamed": "calls the service",
  "N/llm.embed": "calls the service",
  "N/llm.evaluatePrompt": "calls the service",
  "N/llm.evaluatePromptStreamed": "calls the service",
  "N/llm.executePrompt": "calls the service",
  "N/llm.executePromptStreamed": "calls the service",
  "N/llm.generateText": "calls the service",
  "N/llm.generateTextStreamed": "calls the service",
  "N/llm.reRank": "calls the service",
  "N/machineTranslation.translate": "calls the service",
  "N/manufacturing/productionCharges.*": "changes a transaction",
  "N/piremoval.deleteTask": "deletes a task",
  "N/redirect.*": "would redirect the runner's own answer",
  "N/sftp.*": "reaches an outside host",
  "N/sso.*": "creates a login token",
  "N/transaction.*": "voids a transaction",
  "N/ui/message.*": "is a client module",
  "N/workbook.createDimensionSort": "does not exist on the server",
  "N/workbook.createMeasure": "does not exist on the server",
  "N/workbook.createMeasureSort": "does not exist on the server",
  "N/workbook.loadWorkbook": "does not exist on the server",
  "N/workflow.*": "changes a record",
};

/** Functions whose required options other results pages test, all of them. */
const TESTED_BEFORE = [
  "N/documentCapture.documentToStructure",
  "N/documentCapture.documentToText",
  "N/format.format",
  "N/format.parse",
  "N/http.get",
  "N/https.get",
  "N/https.requestSuitelet",
  "N/record.load",
  "N/search.create",
  "N/search.lookupFields",
];

test("the require-options-missing probes leave out each required option of every function without evidence, one at a time", () => {
  const typings = extractTypings();
  const covered = new Set<string>();
  for (const slug of MISSING_OPTION_PROBES) {
    const { calls, names, result } = runMissingOptionsOf(slug);
    assert.deepEqual(result["modules not loaded"], {}, slug);
    for (const name of names) {
      assert.ok(!covered.has(name), `${name} is in two probes`);
      covered.add(name);
      const dot = name.lastIndexOf(".");
      const shapes =
        typings[name.slice(0, dot)]?.functions[name.slice(dot + 1)];
      assert.ok(Array.isArray(shapes), name);
      const required = shapes.map(([needed]) => needed);
      const left = Object.keys(result[name] ?? {})
        .filter((key) => key.startsWith("without "))
        .map((key) => key.slice("without ".length))
        .sort();
      // `https.post` without `body` is tested on its own.
      if (name === "N/https.post") assert.deepEqual(left, ["url"]);
      else {
        assert.ok(
          required.some((o) => o.toSorted().join() === left.join()),
          `${name} leaves out ${left}, not ${required.join(" or ")}`,
        );
      }
      const shape =
        required.find((o) => o.toSorted().join() === left.join()) ??
        required[0];
      for (const option of left) {
        const others = (shape ?? []).filter((o) => o !== option);
        assert.ok(
          calls.some(
            ([fn, options]) =>
              fn === name &&
              !(option in options) &&
              others.every((o) => options[o] !== undefined),
          ),
          `${name} is not called without only ${option}`,
        );
      }
    }
  }
  const missed: string[] = [];
  for (const [module, { functions }] of Object.entries(typings)) {
    for (const [fn, shapes] of Object.entries(functions)) {
      const name = `${module}.${fn}`;
      if (!shapes || shapes.some(([needed]) => needed.length === 0)) continue;
      const elsewhere =
        TESTED_BEFORE.includes(name) ||
        /^N\/(render|url)\./.test(name) ||
        name in NOT_CALLED ||
        `${module}.*` in NOT_CALLED;
      if (covered.has(name) === elsewhere) missed.push(name);
    }
  }
  assert.deepEqual(
    missed,
    [],
    "each is in one probe or has a reason not to be",
  );
});

test("the require-options-missing probes name no standard record to change, no host and no value", () => {
  const { calls } = runMissingOptionsOf("require-options-missing-writing");
  for (const [name, options] of calls) {
    const text = JSON.stringify(options);
    if (name.startsWith("N/record.")) {
      const types = text.match(/"(?:type|fromType|toType)":"[^"]*"/g) ?? [];
      for (const type of types) assert.match(type, /customrecord_x_sc/, name);
      assert.ok(!options.id || options.id === 999999999, name);
    }
    if (/^N\/https?[./]/.test(name)) {
      assert.ok(["probe", undefined].includes(options.url as string), name);
    }
  }
  for (const slug of MISSING_OPTION_PROBES) {
    const { result } = runMissingOptionsOf(slug, (name) => {
      if (/create|load/i.test(name)) {
        return { getExpressionFromColumn: () => ({}), secret: "SECRET 87654" };
      }
      throw nsError(
        "ODD",
        "customrecord_x_sc at https://1234567.app.example/x, 1234567.app.netsuite.com, id 87654",
      );
    });
    assert.doesNotMatch(
      JSON.stringify(result),
      /SECRET|87654|1234567|customrecord_x/,
      slug,
    );
  }
});

test("a require-options-missing probe loses only the cases of a module that does not load", () => {
  const result = runProbe(
    "require-options-missing-more",
    {},
    {},
    {
      require: (
        [name]: string[],
        ok: (m: unknown) => void,
        fail: (e: Error) => void,
      ) =>
        name === "N/encode"
          ? ok({ convert: () => "x" })
          : fail(nsError("MODULE_DOES_NOT_EXIST", String(name))),
    },
    { only: "all" },
  ) as Record<string, Record<string, string>>;
  assert.equal(
    result["N/encode.convert"]?.["without string"],
    "accepted, returned a value of type string",
  );
  assert.match(
    String(result["N/xml.escape"]?.inconclusive),
    /N\/xml did not load/,
  );
  assert.match(
    String(result["modules not loaded"]?.["N/xml"]),
    /^THROWS: MODULE_DOES_NOT_EXIST/,
  );
});

/** A clock that moves on by `step` milliseconds each time it is read. */
function movingClock(step: number) {
  let now = 0;
  return {
    now: () => {
      now += step;
      return now;
    },
  };
}

test("serverwidget-client-script-conflict-real-file answers for each kind of page first, and lists what its budget skips", () => {
  const keep = (page: Result, property: string, value: unknown) => {
    page[property] = value;
  };
  const all = runRealClientScript(keep);
  assert.deepEqual(all.skipped, []);
  // Two controls and two orders for each of three kinds, before anything else.
  const cases = (result: Result) =>
    Object.keys(result).filter((key) => /^(Form|Assistant|List): /.test(key));
  const first = cases(all).slice(0, 12);
  assert.equal(first.filter((key) => key.includes(", then ")).length, 6);
  const short = runRealClientScript(keep, undefined, {
    globals: { Date: movingClock(1500) },
  });
  assert.deepEqual(short.answered, { Assistant: true, Form: true, List: true });
  const skipped = short.skipped as unknown as string[];
  assert.ok(skipped.length > 0);
  assert.ok(skipped.every((key) => !(key in short)));
  const none = runRealClientScript(keep, undefined, {
    globals: { Date: movingClock(60000) },
  });
  assert.deepEqual(cases(none), []);
  assert.deepEqual(none.answered, {
    Assistant: false,
    Form: false,
    List: false,
  });
  const list = runRealClientScript(keep, undefined, { page: "List" });
  assert.deepEqual(list.answered, { List: true });
  assert.ok(cases(list).every((key) => key.startsWith("List: ")));
});

test("the require-options-missing probes call only functions the server has", () => {
  const { without, withPromise } = JSON.parse(
    readFileSync(join(probesDir, "server-promise-members.expect.json"), "utf8"),
  ) as Record<string, Record<string, string[]>>;
  const called = MISSING_OPTION_PROBES.flatMap((slug) => {
    const { calls, names } = runMissingOptionsOf(slug);
    return [...names, ...calls.map(([name]) => name)];
  });
  const absent = [...new Set(called)].filter((name) => {
    const dot = name.lastIndexOf(".");
    const module = name.slice(0, dot);
    const known = [
      ...(without?.[module] ?? []),
      ...(withPromise?.[module] ?? []),
    ];
    return known.length > 0 && !known.includes(name.slice(dot + 1));
  });
  assert.deepEqual(absent, []);
  // That run did not load this one, so whether it has its function is not known.
  assert.ok(!without?.["N/scriptTypes/restlet"]);
});

for (const slug of MISSING_OPTION_PROBES) {
  test(`${slug} marks an error that proves nothing, and keeps one that does`, () => {
    /** Every call without an option, where the function under test throws `error`. */
    const outcomes = (error: (options: Result) => Error) =>
      runMissingOptionsOf(slug).names.flatMap((name) => {
        // No function is needed to build its own options, so only its cases fail.
        const { result } = runMissingOptionsOf(
          slug,
          (called, options) => {
            if (called === name) throw error(options);
            return { getExpressionFromColumn: () => ({}) };
          },
          { only: name },
        );
        const left = Object.entries(result[name] ?? {}).filter(([key]) =>
          key.startsWith("without "),
        );
        assert.ok(left.length > 0, name);
        return left.map(([, outcome]) => outcome);
      });
    const keys = (options: Result) => Object.keys(options).sort().join();
    for (const outcome of outcomes(() => nsError("UNEXPECTED_ERROR", "same"))) {
      assert.match(
        outcome,
        /^INCONCLUSIVE, (the control fails with the same error|no control to compare with): THROWS/,
      );
    }
    for (const outcome of outcomes((options) =>
      nsError("INSUFFICIENT_PERMISSION", keys(options)),
    )) {
      assert.match(outcome, /^INCONCLUSIVE, a permission error: THROWS/);
    }
    for (const outcome of outcomes((options) =>
      nsError("TypeError", `x.${keys(options)} is not a function`),
    )) {
      assert.match(outcome, /^INCONCLUSIVE, a function is missing: THROWS/);
    }
    for (const outcome of outcomes((options) =>
      nsError("SSS_MISSING_REQD_ARGUMENT", `given only ${keys(options)}`),
    )) {
      assert.match(outcome, /^THROWS: SSS_MISSING_REQD_ARGUMENT/);
    }
  });

  test(`${slug} says what its time budget skipped, and runs only what \`only\` names`, () => {
    const late = runMissingOptionsOf(slug, undefined, {
      globals: { Date: movingClock(slug.endsWith("g") ? 1000 : 3000) },
    });
    const skipped = Object.values(late.result).filter(
      (out) =>
        (out as unknown) === "SKIPPED: out of time" ||
        Object.values(out ?? {}).includes("SKIPPED: out of time"),
    );
    assert.ok(skipped.length > 0);
    const all = runMissingOptionsOf(slug);
    assert.deepEqual(late.names, all.names, "a skipped case is still listed");
    const one = all.names.at(-1) ?? "";
    assert.deepEqual(
      runMissingOptionsOf(slug, undefined, { only: one }).names,
      [one],
    );
    const nothing = runMissingOptionsOf(slug, undefined, { only: "N/none" });
    assert.deepEqual(nothing.names, []);
    assert.match(String(nothing.result.matched), /no function/);
  });
}

test("require-options-missing-writing runs N/record and N/task first", () => {
  const { names } = runMissingOptionsOf("require-options-missing-writing");
  const head = names.slice(0, 11);
  assert.ok(
    head.every((name) => /^N\/(record|task)/.test(name)),
    String(head),
  );
});

test("require-options-missing-more marks a function that does not exist", () => {
  const result = runProbe(
    "require-options-missing-more",
    {},
    {},
    { require: (_names: string[], ok: (m: unknown) => void) => ok({}) },
    { only: "N/xml" },
  ) as Record<string, Record<string, string>>;
  assert.equal(
    result["N/xml.escape"]?.inconclusive,
    "the function does not exist here",
  );
});

test("require-options-missing-workbook still tests every function when no dataset can be made", () => {
  const { names, result } = runMissingOptionsOf(
    "require-options-missing-workbook",
    (name) => {
      if (name === "N/dataset.create") {
        throw nsError("INSUFFICIENT_PERMISSION", "no");
      }
      return {};
    },
  );
  assert.equal(result["dataset used"], "a plain object (stand-in)");
  for (const name of names) {
    assert.equal(result[name]?.inconclusive, undefined, name);
  }
  assert.match(
    String(result["N/workbook.createTable"]?.["without dataset"]),
    /^accepted/,
  );
});

/** Runs server-dialog-calls, whose `run` is async, with a stub N/ui/dialog. */
async function runDialog(method: string, dialog: Result | undefined) {
  let factory: (() => { run: Fn }) | undefined;
  runInNewContext(
    readFileSync(join(probesDir, "server-dialog-calls.js"), "utf8"),
    {
      define: (_deps: string[], f: () => { run: Fn }) => {
        factory = f;
      },
      require: (
        _names: string[],
        ok: (module: Result) => void,
        fail: (e: Error) => void,
      ) =>
        dialog
          ? ok(dialog)
          : fail(nsError("MODULE_DOES_NOT_EXIST", "N/ui/dialog")),
    },
  );
  assert.ok(factory);
  const run = factory().run as (params: Result) => Promise<Result>;
  return JSON.parse(JSON.stringify(await run({ method }))) as Result;
}

test("server-dialog-calls tells a throw, a value and a resolved, rejected or pending Promise apart", async () => {
  const dialog = {
    alert: (options?: object) =>
      options ? new Promise(() => {}) : Promise.resolve(true),
    confirm: (options?: object) =>
      options ? undefined : Promise.reject(nsError("ODD", "no")),
    create: () => {
      throw nsError("ReferenceError", "window is not defined");
    },
  };
  const all = await runDialog("all", dialog);
  assert.equal(
    all["alert, title and message"],
    "returned a Promise, pending after 200 turns",
  );
  assert.equal(
    all["alert, no argument"],
    "returned a Promise that resolved: boolean: true",
  );
  assert.equal(
    all["confirm, title and message"],
    "returned undefined: undefined",
  );
  assert.equal(
    all["confirm, no argument"],
    "returned a Promise that REJECTS: ODD: no",
  );
  assert.equal(
    all["create, one button"],
    "THROWS: ReferenceError: window is not defined",
  );
  assert.match(
    String(all["a method that does not exist (control)"]),
    /^THROWS: TypeError/,
  );

  const one = await runDialog("confirm", dialog);
  assert.deepEqual(
    Object.keys(one).filter((key) => /^(alert|confirm|create),/.test(key)),
    ["confirm, title and message", "confirm, no argument"],
  );
  assert.equal(
    (await runDialog("all", undefined)).loaded,
    "error: MODULE_DOES_NOT_EXIST: N/ui/dialog",
  );
});

/**
 * Runs require-n-module-js-extension. `resolve` maps an asked name to the name the
 * module is kept under, or undefined when NetSuite would refuse it.
 */
function runJsExtension(
  resolve: (name: string) => string | undefined,
  hooks: { remove?: () => void; save?: () => void } = {},
) {
  const files = new Map<string, string>();
  const modules = new Map<string, object>();
  const loadedNames = new Set<string>();
  const load = (name: string): object => {
    if (name.startsWith("/")) {
      const code = files.get(`${name.slice(1)}.js`);
      assert.ok(code, `${name} was not saved`);
      let exported: object | undefined;
      runInNewContext(code, {
        define: ([dependency]: string[], factory: (m: object) => object) => {
          exported = factory(load(dependency ?? ""));
        },
      });
      assert.ok(exported);
      return exported;
    }
    const key = resolve(name);
    if (key === undefined || key.startsWith("N/doesnotexist")) {
      throw nsError(
        "MODULE_DOES_NOT_EXIST",
        `Module does not exist: ${name}.js`,
      );
    }
    loadedNames.add(name);
    const module = modules.get(key) ?? {
      parse: ({ value }: { value: string }) => Number(value),
      Type: { FLOAT: "float" },
    };
    modules.set(key, module);
    return module;
  };
  const require = (
    name: string | string[],
    callback?: (module: object) => void,
  ) => {
    if (Array.isArray(name)) return callback?.(load(name[0] ?? ""));
    if (!loadedNames.has(name)) {
      throw nsError("Error", `Module name "${name}" has not been loaded yet`);
    }
    return load(name);
  };
  const file = {
    create: ({ contents, name }: { contents: string; name: string }) => ({
      save: () => {
        hooks.save?.();
        files.set(`scratch/${name}`, contents);
        return `scratch/${name}`;
      },
    }),
    delete: ({ id }: { id: string }) => {
      hooks.remove?.();
      assert.ok(files.delete(id));
    },
    load: ({ id }: { id: string }) => ({ path: id }),
    Type: { JAVASCRIPT: "JAVASCRIPT" },
  };
  const result = runProbe(
    "require-n-module-js-extension",
    { "N/file": file, require },
    scratchContext,
    { require },
  );
  assert.doesNotMatch(JSON.stringify(result), /ssv-run-/);
  return { left: files.size, result };
}

test("require-n-module-js-extension tells one module, a second copy and a refusal apart", () => {
  const FIRST = 'require("<name>.js"), first';
  const LISTED = 'require(["<name>.js"], callback)';
  const PLAIN = 'require(["<name>"], callback) (control)';
  const AGAIN = 'require("<name>.js"), after both';
  const COMPARED = "the .js module against the control";
  const USED = "N/format.js used: parse of the text 1234.5";
  const cases = (result: Result) =>
    Object.entries(result).filter(
      ([key]) => /^N\//.test(key) && key !== USED && !/doesnotexist/.test(key),
    ) as [string, Record<string, string>][];

  const JS = 'define(["N/file.js"])';
  const CONTROL = 'define(["N/file"]) (control)';
  const DEFINED = "N/file: the .js dependency against the control";
  const defined = (result: Result) =>
    result["in a define list"] as Record<string, unknown>;

  const { left, result: same } = runJsExtension((name) =>
    name.replace(/\.js$/, ""),
  );
  assert.equal(left, 0);
  assert.match(String(defined(same)[JS]), /^the module loaded, .* 2 members/);
  assert.equal(defined(same)[DEFINED], "the same object");
  assert.equal(defined(same)["files saved"], 6);
  assert.equal(defined(same)["files deleted"], 6);
  for (const name of ["N/doesnotexist", "N/doesnotexist.js"]) {
    assert.match(
      String(defined(same)[`define(["${name}"]) (control, should be refused)`]),
      /^the module did not load: THROWS: MODULE_DOES_NOT_EXIST/,
    );
  }
  assert.equal(cases(same).length, 10);
  for (const [key, value] of cases(same)) {
    // The saved modules asked for N/file.js first.
    if (key !== "N/file")
      assert.match(value[FIRST] ?? "", /has not been loaded yet/, key);
    assert.match(value[LISTED] ?? "", /^callback, gave object with 2/, key);
    assert.match(value[AGAIN] ?? "", /^returned, gave object/, key);
    assert.equal(value[COMPARED], "the same object", key);
  }
  assert.equal(same[USED], 1234.5);
  const bad = same["N/doesnotexist (control, should be refused)"] as Record<
    string,
    string
  >;
  assert.match(bad[LISTED] ?? "", /^THROWS: MODULE_DOES_NOT_EXIST/);
  assert.match(bad[PLAIN] ?? "", /^THROWS: MODULE_DOES_NOT_EXIST/);

  for (const [key, value] of cases(runJsExtension((name) => name).result)) {
    assert.equal(
      value[COMPARED],
      "another object with the same member names",
      key,
    );
  }
  const { left: leftRefused, result: refused } = runJsExtension((name) =>
    name.endsWith(".js") ? undefined : name,
  );
  assert.equal(leftRefused, 0);
  assert.match(
    String(defined(refused)[JS]),
    /^the module did not load: THROWS: MODULE_DOES_NOT_EXIST/,
  );
  assert.match(String(defined(refused)[CONTROL]), /^the module loaded/);
  assert.match(String(defined(refused)[DEFINED]), /^not comparable/);
  for (const [key, value] of cases(refused)) {
    assert.match(value[LISTED] ?? "", /^THROWS: MODULE_DOES_NOT_EXIST/, key);
    assert.match(value[PLAIN] ?? "", /^callback, gave object/, key);
    assert.match(value[COMPARED] ?? "", /^not comparable/, key);
  }
  assert.equal(refused[USED], "not loaded");

  const kept = runJsExtension((name) => name, {
    remove: () => {
      throw nsError("CANT_DELETE", "scratch/ssv-run-define-1.js");
    },
  });
  assert.equal(kept.left, 6);
  assert.equal(defined(kept.result)["files deleted"], 0);
  assert.match(
    String(defined(kept.result)["to find what is left"]),
    /scratch folder .* files named ssv-/,
  );
  const unsaved = runJsExtension((name) => name, {
    save: () => {
      throw nsError("INSUFFICIENT_PERMISSION", "no uploads");
    },
  });
  assert.match(
    String(defined(unsaved.result)[JS]),
    /^SAVE THROWS: INSUFFICIENT_PERMISSION/,
  );
  assert.equal(cases(unsaved.result).length, 10);
});

type OrderHooks = {
  afterCreate?: (order: Result) => void;
  beforeCreate?: (attempt: number) => void;
  clock?: () => number;
  createpo?: string;
  find?: () => void;
  leftover?: boolean;
  remove?: () => void;
  stuck?: string;
  submit?: (values: Result, stored: Result, given: Result) => void;
};

/**
 * Runs submit-fields-orders against a made-up account that holds one order of
 * somebody else's. Real ids are 5-digit repeats of 3 to 8, so that one in the
 * output is seen.
 */
function runOrders(type: string, hooks: OrderHooks = {}) {
  const FOREIGN = 88888;
  const EXTERNAL = `suitescript-verify-submit-fields-${type}`;
  const orders = new Map<number, Result>([
    [FOREIGN, { externalid: "theirs", memo: "theirs" }],
  ]);
  if (hooks.leftover) orders.set(77777, { externalid: EXTERNAL, memo: "old" });
  const log: string[] = [];
  const touched = new Set<number>();
  let creates = 0;
  let nextId = 44444;
  const fields = [
    "memo",
    "status",
    "total",
    "trandate",
    "otherrefnum",
    "location",
    "department",
    "class",
    "shipdate",
    "duedate",
    "terms",
    "shippingcost",
    "shipmethod",
    "shipcomplete",
    "message",
  ];
  const own = () =>
    [...orders].filter(([, order]) => order.externalid === EXTERNAL);
  const makeRecord = (values: Result, id?: number) => {
    let line: Result | undefined;
    let lines = 0;
    const rec: Record<string, unknown> = {
      cancelLine: () => {
        line = undefined;
        return rec;
      },
      commitLine: () => {
        lines += 1;
        return rec;
      },
      getCurrentSublistValue: () => hooks.createpo ?? "",
      getField: ({ fieldId }: { fieldId: string }) =>
        fieldId === "class"
          ? null
          : {
              getSelectOptions: () =>
                [-1, 55555, 66666].map((value) => ({ value: String(value) })),
            },
      getFields: () => fields,
      getLineCount: () => lines,
      getValue: ({ fieldId }: { fieldId: string }) =>
        fieldId === hooks.stuck ? true : values[fieldId],
      save: () => {
        if (id !== undefined) {
          log.push("save");
          orders.set(id, { ...values });
          return id;
        }
        creates += 1;
        hooks.beforeCreate?.(creates);
        if (own().length > 0) throw nsError("DUP_RCRD", "exists");
        const stored = { ...values, status: "Pending", total: 1 };
        orders.set(nextId, stored);
        log.push("create");
        nextId += 11111;
        hooks.afterCreate?.(stored);
        return nextId - 11111;
      },
      selectNewLine: () => {
        line = {};
        return rec;
      },
      setCurrentSublistValue: ({ value }: { value: unknown }) => {
        assert.ok(line, "a value was set with no line selected");
        if (value === 33333) {
          throw nsError("INVALID_KEY", 'item 33333 for "Real Name"');
        }
        return rec;
      },
      setValue: ({ fieldId, value }: { fieldId: string; value: unknown }) => {
        values[fieldId] = value;
        if (fieldId === "entity") {
          Object.assign(values, {
            paymentoption: "66666",
            subsidiary: "2",
            tobeemailed: true,
          });
        }
        return rec;
      },
    };
    return rec;
  };
  const get = (id: number) => {
    touched.add(id);
    const order = orders.get(id);
    if (!order) throw nsError("RCRD_DSNT_EXIST", "missing");
    return order;
  };
  const rowsFor = (sql: string) => {
    if (/FROM location/.test(sql)) {
      return [
        { id: 55555, subsidiary: "12" },
        { id: 66666, subsidiary: "1, 2" },
      ];
    }
    return [{ id: 55555 }, { id: 66666 }];
  };
  const result = runProbe(
    "submit-fields-orders",
    {
      "N/query": {
        runSuiteQL: ({
          params,
          query,
        }: {
          params: unknown[];
          query: string;
        }) => {
          if (/t\.memo = \?/.test(query)) {
            return {
              asMappedResults: () =>
                [...orders]
                  .filter(([, order]) => order.memo === params[1])
                  .map(([id]) => ({ id })),
            };
          }
          if (/externalid/.test(query)) throw nsError("NO_QUERY", "externalid");
          return { asMappedResults: () => rowsFor(query) };
        },
      },
      "N/record": {
        create: ({ type: asked }: { type: string }) => {
          assert.equal(asked, type);
          return makeRecord({});
        },
        delete: ({ id }: { id: number }) => {
          log.push("delete");
          get(id);
          hooks.remove?.();
          orders.delete(id);
        },
        load: ({ id }: { id: number }) => makeRecord({ ...get(id) }, id),
        submitFields: ({
          id,
          options: given,
          values,
        }: {
          id: number;
          options: Result;
          values: Result;
        }) => {
          log.push(`submit ${Object.keys(values).join()}`);
          const stored = get(id);
          const { ssv_no_such_field: _made, total: _total, ...real } = values;
          (hooks.submit ?? ((v, s) => Object.assign(s, v)))(
            real,
            stored,
            given,
          );
        },
      },
      "N/search": {
        create: ({ type: asked }: { type: string }) => ({
          run: () => ({
            getRange: () => {
              if (asked === "item") return [{ id: 33333 }, { id: 66666 }];
              hooks.find?.();
              return own().map(([id]) => ({ id }));
            },
          }),
        }),
        lookupFields: ({ columns, id }: { columns: string[]; id: number }) =>
          columns[0] === "memo"
            ? { memo: orders.get(id)?.memo }
            : { [columns[0] ?? ""]: "1/1/2026" },
      },
    },
    scratchContext,
    {
      Date: hooks.clock
        ? class extends Date {
            static override now = hooks.clock ?? Date.now;
          }
        : Date,
    },
    { type },
  ) as Record<string, Result>;
  assert.doesNotMatch(
    JSON.stringify(result),
    /([3-8])\1{4}|ssv-run-|Real Name/,
  );
  assert.ok(!touched.has(FOREIGN) && !touched.has(77777));
  assert.deepEqual(orders.get(FOREIGN), {
    externalid: "theirs",
    memo: "theirs",
  });
  return { left: own().length, log, result };
}

const TOGETHER = "submitFields, the fields together";
const count = (log: string[], step: string) =>
  log.filter((done) => done === step).length;

for (const type of ["salesorder", "purchaseorder"]) {
  test(`submit-fields-orders creates one ${type}, tells saved from unsaved fields and deletes it`, () => {
    const { left, log, result } = runOrders(type);
    assert.equal(count(log, "create"), 1);
    assert.equal(count(log, "delete"), 1);
    assert.equal(left, 0);
    assert.equal(result["order deleted"], true);
    assert.equal(result["found by its external id"], true);
    assert.equal(
      result["submitFields memo (control)"]?.memo,
      "saved: <memo> to <memo> 1",
    );
    assert.match(String(result[TOGETHER]?.trandate), /^saved: 20/);
    assert.equal(result[TOGETHER]?.location, "saved: one option to another");
    assert.deepEqual(result["no other option to choose, so not asked"], [
      "class",
    ]);
    assert.equal(
      result["submitFields, a made-up field (control)"]?.ssv_no_such_field,
      "not saved: still absent",
    );
    assert.match(
      String(result["submitFields total, a calculated field (control)"]?.total),
      /^not saved: still 1/,
    );
    assert.deepEqual(result["not asked alone, out of time"], []);
    assert.deepEqual(result["borrowed records after"], {
      entity: "unchanged",
      item: "unchanged",
    });
    // Never asked: these release the order, send mail or touch other records.
    assert.doesNotMatch(
      log.join("\n"),
      /orderstatus|approval|tobe|entity|subsidiary|currency|externalid/,
    );

    const ignored = runOrders(type, {
      submit: (values, stored) => {
        const { message: _ignored, ...rest } = values;
        Object.assign(stored, rest);
      },
    }).result;
    assert.match(String(ignored[TOGETHER]?.message), /^not saved: /);
    assert.match(
      String(ignored["load, setValue and save (control)"]?.message),
      /^saved: /,
    );

    const refused = runOrders(type, {
      submit: () => {
        throw nsError("USER_ERROR", 'custbody_private 44444 "Real Name"');
      },
    });
    assert.equal(
      refused.result[TOGETHER]?.call,
      "THROWS: USER_ERROR: <custom> <N> <text>",
    );
    assert.equal(refused.left, 0);
  });
}

test("submit-fields-orders leaves no order behind when a save, a load or a case fails", () => {
  const halfSaved = runOrders("salesorder", {
    afterCreate: () => {
      throw nsError("UNEXPECTED_ERROR", "an afterSubmit script failed");
    },
  });
  assert.equal(count(halfSaved.log, "create"), 1);
  assert.equal(halfSaved.left, 0);
  assert.equal(
    halfSaved.result["order created"],
    "yes, after the refusals listed",
  );

  const noExternalId = runOrders("salesorder", {
    afterCreate: (order) => {
      delete order.externalid;
      throw nsError("UNEXPECTED_ERROR", "failed");
    },
  });
  assert.equal(count(noExternalId.log, "create"), 1);
  assert.equal(count(noExternalId.log, "delete"), 1);
  assert.equal(noExternalId.result["found by its external id"], false);

  const second = runOrders("salesorder", {
    beforeCreate: (attempt) => {
      if (attempt === 1) throw nsError("USER_ERROR", "on hold");
    },
  });
  assert.equal(count(second.log, "create"), 1);
  assert.equal(second.left, 0);

  const emptied = runOrders("salesorder", {
    submit: (_values, stored) => {
      for (const key of Object.keys(stored)) {
        if (key !== "externalid") delete stored[key];
      }
      throw nsError("ODD", "a script emptied the order");
    },
  });
  assert.equal(emptied.left, 0);

  // The search that would find the order fails once, right after the failed save.
  let looks = 0;
  const unseen = runOrders("salesorder", {
    afterCreate: () => {
      throw nsError("UNEXPECTED_ERROR", "failed");
    },
    find: () => {
      looks += 1;
      if (looks === 2) throw nsError("TIMEOUT", "slow");
    },
  });
  assert.equal(count(unseen.log, "create"), 1);
  assert.equal(unseen.left, 0);
});

test("submit-fields-orders saves nothing it should not, and touches no order it did not create", () => {
  for (const hooks of [
    { stuck: "tobeemailed" },
    { stuck: "getauth" },
    { stuck: "paymentoption" },
    { createpo: "DropShip" },
    { leftover: true },
    {
      find: () => {
        throw nsError("NO_SEARCH", "no");
      },
    },
  ] satisfies OrderHooks[]) {
    const { log } = runOrders("salesorder", hooks);
    assert.deepEqual(log, [], JSON.stringify(hooks));
  }
  assert.match(
    String(runOrders("purchaseorder", { leftover: true }).result["not run"]),
    /still there. Delete it by hand .*suitescript-verify probe, delete me/,
  );

  // An order with the external id but another memo is not this run's.
  const other = runOrders("salesorder", {
    afterCreate: (order) => {
      order.memo = "somebody else's";
      throw nsError("UNEXPECTED_ERROR", "failed");
    },
  });
  assert.equal(count(other.log, "delete"), 0);
  assert.match(String(other.result["order deleted"]), /^UNKNOWN, .*by hand/);
});

test("submit-fields-orders says how to find the order when the delete fails, and keeps time for the delete", () => {
  const stuck = runOrders("salesorder", {
    remove: () => {
      throw nsError("CANT_DELETE", "order 44444");
    },
  });
  assert.equal(count(stuck.log, "delete"), 2);
  assert.match(
    String(stuck.result["order deleted"]),
    /^NO, delete it by hand: search transactions for a memo containing "suitescript-verify probe, delete me"/,
  );
  assert.equal(stuck.result["leftover orders after"], 1);

  const unfindable = runOrders("salesorder", {
    afterCreate: (order) => {
      delete order.externalid;
    },
    remove: () => {
      throw nsError("CANT_DELETE", "no");
    },
  });
  assert.match(String(unfindable.result["order deleted"]), /^NO, delete it/);

  // Every look at the clock takes a second.
  let now = 0;
  const slow = runOrders("salesorder", {
    clock: () => {
      now += 1000;
      return now + Date.UTC(2026, 0, 1);
    },
  });
  assert.equal(slow.left, 0);
  // So slow that the cases get no time at all.
  now = 0;
  const slower = runOrders("purchaseorder", {
    clock: () => {
      now += 11000;
      return now + Date.UTC(2026, 0, 1);
    },
  });
  assert.equal(slower.result[TOGETHER], "SKIPPED: out of time");
  assert.equal(slower.result["order deleted"], true);
  assert.equal(slower.left, 0);
});

const WITH_SUITELET_TWIN = ["url-constructors", "url-host-regex"];

test("the URL probes ask the same in a RESTlet and in a Suitelet", () => {
  const code = (slug: string) =>
    readFileSync(join(probesDir, `${slug}.js`), "utf8").split("*/\ndefine(")[1];
  for (const slug of WITH_SUITELET_TWIN) {
    assert.ok(code(slug), slug);
    assert.equal(code(`${slug}-suitelet`), code(slug));
  }
});

test("url-constructors tells a missing constructor from one that works", () => {
  type Case = { isReferenceError?: boolean; name?: string; returned?: unknown };
  const missing = runProbe("url-constructors", {}) as Record<string, Case>;
  for (const key of [
    "control that must fail: a made-up constructor",
    "new URL",
    "new URLSearchParams",
  ]) {
    assert.equal(missing[key]?.name, "ReferenceError", key);
    assert.equal(missing[key]?.isReferenceError, true, key);
  }
  assert.equal(missing["control that must work: new Map"]?.returned, 1);
  const there = runProbe("url-constructors", {}, {}, { URL, URLSearchParams });
  assert.deepEqual(there["new URL"], { returned: "example.com" });
  assert.deepEqual(there["new URLSearchParams"], { returned: "a=b" });
});

test("url-host-regex gives the recorded hosts in Node and prints no at sign", () => {
  const result = runProbe("url-host-regex", {}) as {
    "every host as in Node": boolean;
    encodeURIComponent: { asInNode: boolean };
    hosts: Record<string, { asInNode: boolean; host: string | null }>;
  };
  assert.equal(Object.keys(result.hosts).length, 16);
  assert.equal(result["every host as in Node"], true);
  assert.equal(result.encodeURIComponent.asInNode, true);
  assert.doesNotMatch(JSON.stringify(result), /@/);
});

/** What a stub makes of an OFFSET or a FETCH: `applies` it, or `ignores` it. */
type Clause = "applies" | "ignores";

/** The rows a query over literal rows gives, with its `?` bound in order. */
function literalRows(sql: string, params: number[], offset: Clause): number[] {
  const bound = [...params];
  const text = sql.replace(/\?/g, () => String(bound.shift()));
  assert.equal(bound.length, 0, `params left over: ${sql}`);
  let rows = [...text.matchAll(/SELECT (\d+) AS n FROM DUAL/g)].map((m) =>
    Number(m[1]),
  );
  if (/ DESC\b/.test(text)) rows.reverse();
  const number = (pattern: RegExp) => {
    const match = pattern.exec(text);
    return match ? Number(match[1]) : undefined;
  };
  const above = number(/ n > (\d+)/);
  if (above !== undefined) rows = rows.filter((n) => n > above);
  const skip = number(/OFFSET (\d+) ROWS/);
  if (skip !== undefined && offset === "applies") rows = rows.slice(skip);
  const take = number(/FETCH (?:FIRST|NEXT) (\d+) ROWS ONLY/);
  if (take !== undefined) rows = rows.slice(0, take);
  // ROWNUM: a plain "ROWNUM > n" is never true.
  if (/ROWNUM > /.test(text)) return [];
  const numbered = rows.map((n, index) => ({ n, rn: index + 1 }));
  const to = number(/ROWNUM <= (\d+)/) ?? number(/BETWEEN \d+ AND (\d+)/);
  const after = number(/ rn > (\d+)/);
  const from = number(/BETWEEN (\d+) AND/);
  return numbered
    .filter(({ rn }) => to === undefined || rn <= to)
    .filter(({ rn }) => after === undefined || rn > after)
    .filter(({ rn }) => from === undefined || rn >= from)
    .map(({ n }) => n);
}

type SuiteQLOptions = { pageSize?: number; params?: number[]; query: string };

const literalQuery = (offset: Clause) => ({
  runSuiteQL: ({ params = [], query }: SuiteQLOptions) => ({
    asMappedResults: () =>
      literalRows(query, params, offset).map((n) => ({ n })),
  }),
  runSuiteQLPaged({ pageSize = 50, params = [], query }: SuiteQLOptions) {
    const rows = literalRows(query, params, offset);
    const pages = Math.ceil(rows.length / pageSize);
    return {
      count: rows.length,
      fetch: ({ index }: { index: number }) => ({
        data: {
          results: rows
            .slice(index * pageSize, (index + 1) * pageSize)
            .map((n) => ({ values: [n] })),
        },
      }),
      pageRanges: Array.from({ length: pages }, (_, index) => ({ index })),
    };
  },
});

for (const slug of ["suiteql-offset-params", "suiteql-offset-paged"]) {
  test(`${slug} tells an applied OFFSET from an ignored one`, () => {
    for (const [mode, reading] of [
      ["applies", "applied"],
      ["ignores", "ignored"],
    ] as const) {
      const result = runProbe(slug, { "N/query": literalQuery(mode) });
      for (const [key, value] of Object.entries(result)) {
        const got = (value as { reading?: string }).reading;
        const skips = /OFFSET (?!0)/.test(key) && !/params \[0\]/.test(key);
        const wanted = skips
          ? reading
          : /WHERE n > \?/.test(key)
            ? "applied"
            : "same either way";
        assert.equal(got, wanted, `${mode}: ${key}`);
      }
    }
  });
}

test("suiteql-rownum-paging reads each page as expected and walks to an empty one", () => {
  const result = runProbe("suiteql-rownum-paging", {
    "N/query": literalQuery("ignores"),
  }) as Record<string, { asExpected: boolean }>;
  for (const [key, value] of Object.entries(result)) {
    assert.equal(value.asExpected, true, key);
  }
});

test("suiteql-fetch-union tells a limited set from a limited last branch and from an ignored clause", () => {
  // Real set arithmetic over the literal rows; `scope` is what FETCH and ROWNUM limit.
  const ask = (scope: "whole" | "last" | "nothing") => {
    const set = (query: string) => {
      const [left = "", operator = "", right = ""] = query.split(
        /\) (UNION ALL|UNION|INTERSECT|MINUS) SELECT n FROM/,
      );
      const numbers = (sql: string) =>
        [...sql.matchAll(/SELECT (\d) AS n FROM DUAL/g)].map((m) =>
          Number(m[1]),
        );
      const limits = /FETCH|ROWNUM/.test(query);
      const a = numbers(left);
      const all = numbers(right);
      const b = limits && scope === "last" ? all.slice(0, 1) : all;
      const rows =
        operator === "UNION ALL"
          ? [...a, ...b]
          : operator === "UNION"
            ? [...new Set([...a, ...b])]
            : operator === "INTERSECT"
              ? a.filter((n) => b.includes(n))
              : a.filter((n) => !b.includes(n));
      if (/DESC/.test(query)) rows.sort((x, y) => y - x);
      return limits && scope === "whole" ? rows.slice(0, 1) : rows;
    };
    return runProbe("suiteql-fetch-union", {
      "N/query": {
        runSuiteQL: ({ query }: SuiteQLOptions) => ({
          asMappedResults: () => set(query).map((n) => ({ n })),
        }),
      },
    }) as Record<string, { isTheHighest?: boolean; reading: string }>;
  };
  for (const [scope, reading] of [
    ["whole", "limited the whole"],
    ["last", "limited the last branch only"],
    ["nothing", "not limited"],
  ] as const) {
    for (const [key, value] of Object.entries(ask(scope))) {
      if (/one branch/.test(key)) continue;
      const wanted = /no FETCH/.test(key) ? "not limited" : reading;
      assert.equal(value.reading, wanted, `${scope}: ${key}`);
    }
  }
  const sorted = "UNION sorted in a subquery, ROWNUM <= 1 outside";
  assert.equal(ask("whole")[sorted]?.isTheHighest, true);
});

test("get-permission-record-type names each level and a throw", () => {
  const result = runProbe("get-permission-record-type", {
    "N/record": { Type: { CUSTOMER: "customer", SALES_ORDER: "salesorder" } },
    "N/runtime": {
      getCurrentUser: () => ({
        getPermission({ name }: { name: string }) {
          if (name === "custjob") throw nsError("BAD_NAME", "bad");
          return name === "LIST_CUSTJOB" ? 1 : 0;
        },
      }),
      Permission: { CREATE: 2, EDIT: 3, FULL: 4, NONE: 0, VIEW: 1 },
    },
    "N/search": {
      create: () => ({ run: () => ({ getRange: () => [{ id: "7" }] }) }),
      Type: { CUSTOMER: "customer" },
    },
  });
  assert.equal(result["control: LIST_CUSTJOB, held at VIEW"], "VIEW");
  assert.equal(result["customer (record.Type.CUSTOMER)"], "NONE");
  assert.equal(
    result["custjob, the key without its prefix"],
    "THROWS: BAD_NAME: bad",
  );
  assert.equal(result["control: the role can search customers"], true);
});

/**
 * Runs governance-load-transaction over ten stub records whose loads take
 * `loadMs` of a clock the stubs move, and lists the calls that were made.
 */
function loadTransaction(
  params: { steps: string; type: string },
  { loadMs = 1000, refuse = false } = {},
) {
  let units = 1000;
  let now = 0;
  const calls: string[] = [];
  const spend = (name: string, cost: number, ms = 100) => {
    calls.push(name);
    units -= cost;
    now += ms;
  };
  const result = runProbe(
    "governance-load-transaction",
    {
      "N/query": {
        runSuiteQL: ({ params = [], query }: SuiteQLOptions) => ({
          asMappedResults() {
            spend("query", 10);
            assert.doesNotMatch(query, /ORDER BY|MAX\(/);
            if (!/FROM transactionline/.test(query)) {
              assert.match(query, /ROWNUM <= 10$/);
              return [{ id: 987651 }, { id: 987654 }];
            }
            assert.equal(params.length, 2);
            return [
              { id: 987651, n: 300 },
              { id: 987654, n: 4 },
            ];
          },
        }),
      },
      "N/record": {
        load({ id, type }: { id: number; type: string }) {
          spend("load", type === "customer" ? 5 : 10, loadMs);
          assert.equal(id, type === "customer" ? 987651 : 987654);
          if (refuse) throw nsError("NO_RECORD", 'no "Real Name" 987654');
        },
      },
      "N/runtime": {
        getCurrentScript: () => ({ getRemainingUsage: () => units }),
      },
      "N/search": {
        create: ({ filters }: { filters?: unknown[] }) => ({
          run() {
            assert.equal(filters?.length, 1, "ran a search with no filter");
            return {
              getRange() {
                spend("getRange", 10);
                return [{ id: "987654" }];
              },
            };
          },
        }),
        lookupFields: () => spend("lookupFields", 1),
      },
    },
    {},
    { Date: { now: () => now } },
    params,
  ) as Record<string, { error?: string; seconds?: number; units?: number }>;
  assert.doesNotMatch(JSON.stringify(result), /98765|Real Name/);
  return { calls, result };
}

test("governance-load-transaction measures one type, on the record with the fewest lines", () => {
  const { result } = loadTransaction({ steps: "all", type: "salesorder" });
  assert.deepEqual(result["record.load"], { seconds: 1, units: 10 });
  assert.equal(result["record.load, dynamic"]?.units, 10);
  assert.equal(result["search.create, no filter, never run"]?.units, 0);
  assert.equal(result["getRange() of one row"]?.units, 10);
  assert.equal(result["lines of the one used"], "20 or fewer");
  assert.equal(result["the search found it"], true);
  const customer = loadTransaction({ steps: "all", type: "customer" }).result;
  assert.equal(customer["record.load"]?.units, 5);
  const refused = loadTransaction(
    { steps: "load", type: "invoice" },
    { refuse: true },
  ).result;
  assert.equal(
    refused["record.load"]?.error,
    "THROWS: NO_RECORD: no <text> <N>",
  );
});

test("governance-load-transaction leaves out what would run too long, and runs one group of steps", () => {
  const slow = loadTransaction(
    { steps: "all", type: "salesorder" },
    { loadMs: 20000 },
  );
  assert.equal(slow.result["record.load"]?.seconds, 20);
  assert.match(String(slow.result["record.load, again"]), /^not started/);
  assert.equal(slow.calls.filter((name) => name === "load").length, 1);
  const calls = (steps: string) =>
    loadTransaction({ steps, type: "journalentry" }).calls;
  assert.deepEqual(calls("create"), []);
  assert.deepEqual(calls("find"), ["query", "query"]);
  assert.deepEqual(calls("load"), ["query", "query", "load", "load", "load"]);
  assert.deepEqual(calls("search"), [
    "query",
    "query",
    "lookupFields",
    "getRange",
  ]);
});

/** A server-style `require`: it calls back before it returns, or fails for a module not given. */
const requireOf =
  (modules: Record<string, unknown>) =>
  (
    [name]: [string],
    ok: (module: unknown) => void,
    fail: (error: Error) => void,
  ) =>
    Object.hasOwn(modules, name)
      ? ok(modules[name])
      : fail(nsError("MODULE_DOES_NOT_EXIST", name));

test("module-enum-entries prints names and values, but no currency or custom object", () => {
  type Enum = Record<string, unknown>;
  const result = runProbe(
    "module-enum-entries",
    {},
    {},
    {
      require: requireOf({
        "N/format/i18n": { Currency: { CAD: "CAD", USD: "USD" } },
        "N/query": {
          Operator: () => undefined,
          RelativeDateRange: { LAST_WEEK: { end: { id: "e" }, start: "s" } },
          SortLocale: { ARABIC: "ARABIC", THAI_M: "thai" },
          Type: { CUSTOMER: "customer", MINE: "customrecord_secret" },
        },
      }),
    },
  ) as Record<string, Record<string, Enum>>;
  assert.deepEqual(result["N/format/i18n"]?.Currency, {
    count: 2,
    namesAreThreeCapitals: true,
    type: "object",
    valuesAreTheNames: true,
  });
  const query = result["N/query"];
  assert.equal(query?.MetadataProvider, "undefined");
  assert.equal(query?.Operator?.type, "function");
  assert.deepEqual(query?.SortLocale?.sameAsName, ["ARABIC"]);
  assert.deepEqual(query?.SortLocale?.values, { THAI_M: "thai" });
  assert.deepEqual(query?.RelativeDateRange?.values, {
    LAST_WEEK: { end: { id: "e" }, start: "s" },
  });
  assert.equal(query?.Type?.customNotPrinted, 1);
  assert.match(String(result["N/record"]?.loaded), /^error: MODULE_DOES/);
  assert.doesNotMatch(JSON.stringify(result), /CAD|secret/);
});

test("module-enum-entries-writing prints the constants and the enum", () => {
  const result = runProbe(
    "module-enum-entries-writing",
    {},
    {},
    {
      require: requireOf({
        "N/sftp": { MIN_PORT_NUMBER: 0, Sort: { A: "a" } },
      }),
    },
  ) as Record<string, Record<string, unknown>>;
  assert.equal(result["N/sftp"]?.MIN_PORT_NUMBER, 0);
  assert.deepEqual(result["N/sftp"]?.Sort, { A: "a" });
  assert.match(String(result["N/action"]?.loaded), /^error: MODULE_DOES/);
});

type Address = Record<string, unknown>;
type StubCustomer = { lines: Address[]; values: Record<string, unknown> };

/**
 * N/ modules over an in-memory customer table that starts with one customer of
 * somebody else's. `commitNeeded` is the behaviour address-subrecord-commit asks
 * about: whether an address without `commit()` is lost.
 */
function customerAccount(
  options: {
    commitNeeded?: boolean;
    deleteFails?: boolean;
    failSaveAfterStoring?: boolean;
    leftover?: string;
    locked?: boolean;
    refuseAddress?: boolean;
    refuseNames?: boolean;
  } = {},
) {
  const customers = new Map<string, StubCustomer>([
    [
      "111111",
      {
        lines: [],
        values: {
          companyname: "Real Customer Inc",
          entityid: "Real Customer Inc",
        },
      },
    ],
  ]);
  if (options.leftover) {
    customers.set("222222", {
      lines: [],
      values: { companyname: "old", externalid: options.leftover },
    });
  }
  let next = 333333;
  let units = 5000;
  let created = 0;
  const touched = new Set<string>();
  const own = (id: string) => {
    touched.add(id);
    const found = customers.get(id);
    if (!found) throw nsError("RCRD_DSNT_EXIST", `no record ${id}`);
    return found;
  };
  const open = (id: string | undefined, isDynamic: boolean) => {
    const from = id ? own(id) : { lines: [], values: {} };
    const values: Record<string, unknown> = { ...from.values };
    const lines = from.lines.map((line) => ({ ...line }));
    let current: { address: Address; index: number; set: Address } | undefined;
    let committed = false;
    const address = (target: Address) => ({
      getValue: ({ fieldId }: { fieldId: string }) => target[fieldId],
      setValue: ({ fieldId, value }: { fieldId: string; value: unknown }) => {
        target[fieldId] = value;
      },
    });
    return {
      commitLine() {
        assert.ok(current && isDynamic);
        const kept =
          options.commitNeeded && !committed ? {} : { ...current.set };
        lines[current.index] = { ...current.address, ...kept };
        current = undefined;
      },
      getCurrentSublistSubrecord() {
        assert.ok(current && isDynamic);
        return {
          ...address(current.set),
          commit() {
            committed = true;
            return null;
          },
        };
      },
      getLineCount: () => lines.length,
      getSublistSubrecord({ line }: { line: number }) {
        assert.ok(!isDynamic);
        const target = lines[line];
        assert.ok(target);
        return address(target);
      },
      getValue: ({ fieldId }: { fieldId: string }) => values[fieldId] ?? "",
      save() {
        units -= 10;
        if (!id && options.refuseNames && values.entityid) {
          throw nsError("USER_ERROR", "entityid 12345 refused");
        }
        const key = id ?? String(next++);
        if (!id) created += 1;
        customers.set(key, { lines, values });
        if (!id && options.failSaveAfterStoring) {
          throw nsError("SCRIPT_ERROR", `a script failed on ${key}`);
        }
        return key;
      },
      selectLine({ line }: { line: number }) {
        current = { address: lines[line] ?? {}, index: line, set: {} };
      },
      selectNewLine() {
        current = { address: {}, index: lines.length, set: {} };
      },
      setSublistValue({ line }: { line: number }) {
        if (options.refuseAddress) throw nsError("NO_ADDRESS", "no address");
        lines[line] ??= {};
      },
      setValue({ fieldId, value }: { fieldId: string; value: unknown }) {
        if (id && options.locked) {
          throw nsError("RCRD_LOCKED_BY_WF", "This record has been locked");
        }
        values[fieldId] = value;
      },
    };
  };
  const modules = {
    "N/query": {
      runSuiteQL: ({
        params = [],
        query,
      }: {
        params?: unknown[];
        query: string;
      }) => ({
        asMappedResults() {
          if (/FROM subsidiary/.test(query)) return [{ id: 444444 }];
          const field = /[ce]\.(externalid|companyname|entityid) = \?/.exec(
            query,
          )?.[1];
          assert.ok(field, query);
          return [...customers]
            .filter(([, { values }]) => values[field] === params[0])
            .map(([id]) => ({ id }));
        },
      }),
    },
    "N/record": {
      create: () => open(undefined, false),
      delete({ id }: { id: string }) {
        own(id);
        if (options.deleteFails) throw nsError("NO_DELETE", `cannot ${id}`);
        units -= 10;
        customers.delete(id);
      },
      load({ id, isDynamic = false }: { id: string; isDynamic?: boolean }) {
        units -= 5;
        return open(id, isDynamic);
      },
      submitFields({
        id,
        values,
      }: {
        id: string;
        values: Record<string, unknown>;
      }) {
        units -= 5;
        Object.assign(own(id).values, values);
      },
    },
    "N/runtime": {
      getCurrentScript: () => ({ getRemainingUsage: () => units }),
    },
    "N/search": {
      lookupFields({ columns, id }: { columns: string[]; id: string }) {
        units -= 1;
        const { values } = own(id);
        return Object.fromEntries(columns.map((name) => [name, values[name]]));
      },
    },
  };
  return { created: () => created, customers, modules, touched };
}

const SCRATCH = { scratch: { prefix: "ssv-run-" } };
const CUSTOMER_PROBES: Array<[string, string, Record<string, string>, string]> =
  [
    [
      "governance-customer-writes",
      "customer",
      {},
      "suitescript-verify-customer-governance",
    ],
    ...["contact", "vendor", "partner"].map(
      (type): [string, string, Record<string, string>, string] => [
        "address-subrecord-commit",
        type,
        { from: "control", type },
        `suitescript-verify-address-commit-${type}`,
      ],
    ),
  ];

for (const [slug, noun, params, externalId] of CUSTOMER_PROBES) {
  const run = (options: Parameters<typeof customerAccount>[0] = {}) => {
    const account = customerAccount(options);
    const result = runProbe(slug, account.modules, SCRATCH, {}, params);
    assert.doesNotMatch(JSON.stringify(result), /\d{5}|Real Customer/);
    assert.ok(!account.touched.has("111111"), "touched another customer");
    return { ...account, result };
  };

  test(`${slug} creates one ${noun}, deletes it and touches no other`, () => {
    const { created, customers, result } = run();
    assert.equal(created(), 1);
    assert.deepEqual([...customers.keys()], ["111111"]);
    assert.equal(result[`${noun} created`], true);
    assert.equal(result["found by its external id"], true);
    assert.equal(result[`${noun} deleted`], true);
    assert.equal(result[`leftover ${noun}s after`], 0);
  });

  test(`${slug} (${noun}) tries again when a name is refused, and cleans up after a save that stored and threw`, () => {
    const renamed = run({ refuseNames: true });
    // A contact has no other name to fall back on, so none is stored.
    assert.equal(renamed.result[`${noun} created`], noun !== "contact");
    assert.equal(renamed.customers.size, 1);
    const stored = run({ failSaveAfterStoring: true });
    assert.equal(stored.created(), 1);
    assert.equal(stored.result[`${noun} deleted`], true);
    assert.equal(stored.customers.size, 1);
  });

  test(`${slug} (${noun}) creates nothing beside a leftover, and says how to find one it could not delete`, () => {
    const before = run({ leftover: externalId });
    assert.equal(before.created(), 0);
    assert.match(String(before.result["not run"]), /Delete it by hand/);
    assert.ok(!before.touched.has("222222"));
    const stuck = run({ deleteFails: true });
    assert.match(String(stuck.result[`${noun} deleted`]), /^NO, delete it by/);
    assert.equal(stuck.result[`leftover ${noun}s after`], 1);
  });
}

test("governance-customer-writes measures each call and shows each write was stored", () => {
  const { modules } = customerAccount();
  const result = runProbe("governance-customer-writes", modules, SCRATCH);
  const units = result.units as Record<string, number>;
  assert.equal(units["record.submitFields, one field"], 5);
  assert.equal(units["save of the loaded customer"], 10);
  assert.equal(units["search.lookupFields (control)"], 1);
  assert.equal(result["submitFields, one field, stored"], true);
  assert.equal(result["submitFields, two fields, comments stored"], true);
  assert.equal(result["save, stored"], true);
});

test("address-subrecord-commit tells a kept address from a lost one, and starts at the case asked", () => {
  const ask = (
    options: Parameters<typeof customerAccount>[0],
    from = "control",
  ) =>
    runProbe(
      "address-subrecord-commit",
      customerAccount(options).modules,
      SCRATCH,
      {},
      { from, type: "vendor" },
    ) as Record<string, { "address saved"?: boolean }>;
  const saved = (result: ReturnType<typeof ask>) =>
    Object.entries(result)
      .filter(([key]) => /^\d: /.test(key))
      .map(([, value]) => value["address saved"]);
  const FIRST = "first address saved in standard mode (control)";
  const kept = ask({ commitNeeded: false });
  assert.deepEqual(saved(kept), [true, true, true, true, false]);
  assert.equal(kept["next from"], "none, every case ran");
  assert.equal(kept[FIRST], true);
  assert.deepEqual(kept["plain load and save (control)"], {
    load: "worked",
    save: "worked",
    "set comments": "worked",
  });
  const lost = ask({ commitNeeded: true });
  assert.deepEqual(saved(lost), [false, true, false, true, false]);
  const later = ask({}, "3");
  assert.deepEqual(saved(later), [true, false]);
  assert.equal(later["plain load and save (control)"], undefined);
  // The new line cases still answer when the first address is refused.
  const bare = ask({ refuseAddress: true });
  assert.equal(bare[FIRST], false);
  assert.deepEqual(saved(bare).slice(0, 2), [true, true]);
});

test("address-subrecord-commit reports a locked record, runs no case and deletes it", () => {
  const { customers, modules } = customerAccount({ locked: true });
  const result = runProbe(
    "address-subrecord-commit",
    modules,
    SCRATCH,
    {},
    { from: "control", type: "contact" },
  );
  assert.deepEqual(result["plain load and save (control)"], {
    load: "worked",
    "set comments": "THROWS: RCRD_LOCKED_BY_WF: This record has been locked",
  });
  assert.match(String(result["next from"]), /^none: a contact cannot be/);
  assert.ok(!Object.keys(result).some((key) => /^\d: /.test(key)));
  assert.equal(result["contact deleted"], true);
  assert.deepEqual([...customers.keys()], ["111111"]);
});

test("address-subrecord-commit starts no case that could not end in time, and names the next one", () => {
  const { created, customers, modules } = customerAccount();
  let now = 0;
  const { load } = modules["N/record"];
  modules["N/record"].load = (options) => {
    now += 5000;
    return load(options);
  };
  const result = runProbe(
    "address-subrecord-commit",
    modules,
    SCRATCH,
    { Date: { now: () => now } },
    { from: "control", type: "contact" },
  );
  // Control 5 s, case 0 15 s, then 10 s each: 30 s gone, and case 2 has no room.
  assert.equal(result["next from"], "2");
  assert.equal(created(), 1);
  assert.deepEqual([...customers.keys()], ["111111"]);
  assert.ok(now <= 36000);
});

/** An `N/query` stub for formulas: `refuse` throws for an options object, `tick` is called at each run. */
function runFormulaTypes(
  options: {
    now?: () => number;
    refuse?: (given: Result) => void;
    tick?: () => void;
  } = {},
  from = "0",
) {
  const make = (given: Result) => {
    options.refuse?.(given);
    return given;
  };
  const names = (...members: string[]) =>
    Object.fromEntries(members.map((name) => [name, name]));
  return runProbe(
    "query-condition-sort-formula-type",
    {
      "N/query": {
        create: (given: {
          columns: Result[];
          condition?: Result;
          sort?: Result[];
        }) => ({
          columns: given.columns.map(make),
          condition: given.condition && make(given.condition),
          createColumn: make,
          createCondition: make,
          root: { createCondition: make },
          runPaged: () => {
            options.tick?.();
            return {
              count: 1,
              fetch: () => ({ data: { results: [{ values: [87654] }] } }),
            };
          },
          sort: given.sort?.map((sort) => ({
            column: make((sort.column as Result | undefined) ?? sort),
          })),
          toSuiteQL: () => ({ query: "SELECT\n  1" }),
        }),
        Operator: names("EQUAL", "GREATER", "IS", "IS_NOT"),
        ReturnType: names("BOOLEAN", "INTEGER", "STRING"),
        Type: {},
      },
    },
    {},
    options.now ? { Date: { now: options.now } } : {},
    { from },
  ) as Record<string, Result>;
}

const formulaCases = (result: Record<string, Result>) =>
  Object.entries(result).filter(
    ([key]) => key !== "engine" && key !== "next from",
  );

test("query-condition-sort-formula-type creates and runs every formula in every way, with and without a type, and returns no field value", () => {
  const result = runFormulaTypes();
  const cases = formulaCases(result);
  const keys = cases.map(([key]) => key);
  /** The cases of each way: 6 formulas x 4 + 1 for a condition, 5 x 2 + 1 for the others. */
  const ways = {
    "Component.createCondition": 25,
    "condition of query.create": 25,
    "Query.createColumn": 11,
    "Query.createCondition": 25,
    "sort of query.create, column options in `column`": 11,
    "sort of query.create, column options in the object": 11,
  };
  for (const [way, count] of Object.entries(ways)) {
    const mine = keys.filter((key) => key.startsWith(`${way}: `));
    assert.equal(mine.length, count, way);
    for (const formula of ["constant", "field {id}", "function"]) {
      for (const type of [", no type", ", type (control)"]) {
        assert.ok(
          mine.some((key) => key.includes(formula) && key.endsWith(type)),
          `${way}: ${formula}${type}`,
        );
      }
    }
  }
  assert.equal(keys.length, 108);
  for (const [key, out] of cases) {
    assert.equal(out.create, "accepted", key);
    assert.equal(out.SuiteQL, "SELECT 1", key);
    assert.match(String(out.run), /^ran/, key);
    const held = out["the object holds"] as Result;
    const typed = key.endsWith(", type (control)");
    assert.equal(held.type !== "undefined", typed, key);
    assert.equal(held.fieldId === "id", key.includes("fieldId"), key);
  }
  assert.equal(result["next from"], "none, every case ran");
  assert.doesNotMatch(JSON.stringify(result), /87654/);
});

test("query-condition-sort-formula-type names the step that refused a formula without a type", () => {
  const result = runFormulaTypes({
    refuse: (given) => {
      if (given.formula && !given.type) {
        throw nsError("INVALID_FORMULA_TYPE", "Invalid formula type: null");
      }
    },
  });
  const create = "THROWS: INVALID_FORMULA_TYPE: Invalid formula type: null";
  for (const [key, out] of formulaCases(result)) {
    if (key.endsWith("no type")) assert.deepEqual(out, { create }, key);
    else assert.match(String(out.run), /^ran/, key);
  }
});

test("query-condition-sort-formula-type stops on time, and the next run goes on from there", () => {
  const ran: number[] = [];
  let from = "0";
  while (/^\d+$/.test(from) && ran.length < 10) {
    let now = 0;
    const result = runFormulaTypes(
      {
        now: () => now,
        tick: () => {
          now += 1000;
        },
      },
      from,
    );
    ran.push(
      formulaCases(result).filter(([, out]) => /^ran/.test(String(out.run)))
        .length,
    );
    from = String(result["next from"]);
  }
  assert.equal(from, "none, every case ran");
  assert.deepEqual(ran, [29, 29, 29, 21]);
});

/** An `N/query` stub for literal rows: a set gives as many rows as it has, and `limit` changes them for a query with a FETCH. */
async function runFetchForms(limit: (rows: number[]) => number[]) {
  const asked: { call: string; params?: number[]; sql: string }[] = [];
  const counts: Record<string, number> = {
    INTERSECT: 2,
    MINUS: 2,
    UNION: 6,
    "UNION ALL": 8,
  };
  const rowsOf = (sql: string) => {
    // The four literal rows of a branch are joined by operators too: leave them out.
    const sets =
      sql
        .toUpperCase()
        .replace(/(?:SELECT \d AS N FROM DUAL(?: UNION ALL )?){4}/g, "")
        .match(/UNION ALL|UNION|INTERSECT|MINUS/g) ?? [];
    // Two operators: the unions of three single rows, and the mixed sets.
    const count = sets.length === 2 ? 3 : (counts[sets[0] ?? ""] ?? 4);
    const rows = Array.from({ length: count }, (_, index) => index + 1);
    return /\bFETCH\b/i.test(sql) ? limit(rows) : rows;
  };
  const resultSet = (rows: number[]) => ({
    asMappedResults: () => rows.map((n) => ({ n })),
  });
  type Options = { pageSize?: number; params?: number[]; query: string };
  const ask = (call: string, { params, query }: Options) => {
    asked.push({ call, params, sql: query });
    return rowsOf(query);
  };
  const runSuiteQL = Object.assign(
    (options: Options) => resultSet(ask("runSuiteQL", options)),
    {
      promise: async (options: Options) =>
        resultSet(ask("runSuiteQL.promise", options)),
    },
  );
  const runSuiteQLPaged = (options: Options) => {
    assert.equal(options.pageSize, 5);
    const rows = ask("runSuiteQLPaged", options);
    const pages = rows.length > 5 ? [rows.slice(0, 5), rows.slice(5)] : [rows];
    return {
      count: rows.length,
      fetch: ({ index }: { index: number }) => ({
        data: resultSet(pages[index] ?? []),
      }),
      pageRanges: pages.map((_, index) => ({ index })),
    };
  };
  const result = await runProbeAsync("suiteql-fetch-union-more", {
    "N/query": { runSuiteQL, runSuiteQLPaged },
  });
  const cases = Object.entries(result).filter(([key]) => key !== "engine") as [
    string,
    { control: Result; FETCH: Result },
  ][];
  return { asked, cases };
}

test("suiteql-fetch-union-more runs every form with and without its FETCH, and reads what was limited", async () => {
  const ignored = await runFetchForms((rows) => rows);
  // 7 with one branch, 22 for each of the 4 sets and 4 more for INTERSECT and
  // MINUS, 2 for each of the 4 mixed sets, 4 for each union of single rows.
  assert.equal(ignored.cases.length, 7 + 22 * 4 + 4 * 2 + 2 * 4 + 4 * 2);
  for (const [key, { control, FETCH }] of ignored.cases) {
    assert.equal(FETCH.reading, "not limited", key);
    if (!key.includes(" then ")) assert.equal(control.asExpected, true, key);
  }
  for (const { params, sql } of ignored.asked) {
    assert.equal(sql.includes("?"), params !== undefined, sql);
    if (params) assert.deepEqual([...params], [1]);
    assert.equal(sql.split("(").length, sql.split(")").length, sql);
  }
  assert.deepEqual([...new Set(ignored.asked.map(({ call }) => call))].sort(), [
    "runSuiteQL",
    "runSuiteQL.promise",
    "runSuiteQLPaged",
  ]);
  const queries = ignored.asked.map(({ call, sql }) => `${call} ${sql}`);
  assert.equal(new Set(queries).size, queries.length, "a query ran twice");

  const limited = await runFetchForms((rows) => rows.slice(0, 1));
  for (const [key, { FETCH }] of limited.cases) {
    assert.equal(FETCH.reading, "limited the whole", key);
    assert.deepEqual(FETCH.rows, [1], key);
  }
});

test("suiteql-fetch-union-more tells a FETCH on the last branch from other counts, and reports a refusal", async () => {
  const last = await runFetchForms((rows) =>
    rows.length === 8 ? rows.slice(0, 5) : rows,
  );
  assert.equal(
    new Map(last.cases).get("UNION ALL, after WITH")?.FETCH.reading,
    "limited the last branch only",
  );
  const odd = await runFetchForms((rows) => rows.slice(0, 3));
  const paged = new Map(odd.cases).get("UNION ALL, runSuiteQLPaged");
  assert.equal(paged?.FETCH.reading, "neither");
  assert.deepEqual(paged?.control, {
    asExpected: true,
    pagedCount: 8,
    rows: [1, 2, 3, 4, 5, 6, 7, 8],
  });
  const refused = await runFetchForms(() => {
    throw nsError("SSS_SEARCH_ERROR_OCCURRED", "syntax error");
  });
  const error = "THROWS: SSS_SEARCH_ERROR_OCCURRED: syntax error";
  for (const [key, { control, FETCH }] of refused.cases) {
    assert.equal(FETCH, error, key);
    assert.ok(Array.isArray(control.rows), key);
  }
});

// The three probes below have not run yet, so what their stubs do is hypothetical,
// not platform behavior: the tests check what each probe makes of an outcome.

/** Runs currency-formatter-locale with a `getCurrencyFormatter` of the caller's choice. */
function runCurrencyFormatter(make: (options: Result) => unknown) {
  return runProbe("currency-formatter-locale", {
    "N/format/i18n": { getCurrencyFormatter: make },
  }) as {
    cases: Record<string, Result | string>;
    "locale used": Result;
    reading: Record<string, string>;
  };
}

test("currency-formatter-locale tells a locale that works from one that is refused, and writes ASCII only", () => {
  const formatter = (text: string) => ({
    currency: "EUR",
    format: ({ number }: { number: number }) => {
      assert.equal(number, 1234.5);
      return text;
    },
    symbol: "\u20ac",
  });
  const neither = () => nsError("NEITHER_ARGUMENT_DEFINED", "mandatory");
  const works = runCurrencyFormatter(({ currency, locale }) => {
    if (currency && locale) {
      throw nsError("MUTUALLY_EXCLUSIVE_ARGUMENTS", "both");
    }
    if (!currency && !locale) throw neither();
    if (currency === "SSV" || locale === "ssv_NO_SUCH") {
      throw nsError("INVALID", "no such value");
    }
    return formatter("1.234,50\u00a0\u20ac");
  });
  assert.deepEqual(works.cases["locale alone, it_IT"], {
    currency: "EUR",
    formatted: "1.234,50\\u00a0\\u20ac",
    symbol: "\\u20ac",
  });
  assert.deepEqual(works.reading, {
    "both, currency and locale":
      "not accepted: THROWS: MUTUALLY_EXCLUSIVE_ARGUMENTS: both",
    "currency alone, another": "accepted, and the formatter works",
    "locale alone, en_US": "accepted, and the formatter works",
    "locale alone, IT_IT as in Oracle's sample":
      "accepted, and the formatter works",
    "locale alone, it_IT": "accepted, and the formatter works",
    neither: "not accepted: THROWS: NEITHER_ARGUMENT_DEFINED: mandatory",
  });

  // The same text for both locales: the call works, but the locale changed nothing.
  assert.deepEqual(works["locale used"], {
    "en_US and it_IT give different text": false,
    "the locale that does not exist": "THROWS: INVALID: no such value",
  });
  const byLocale = runCurrencyFormatter(({ currency, locale }) => {
    if (!currency && !locale) throw neither();
    return formatter(locale === "it_IT" ? "1.234,50 EUR" : "$1,234.50");
  });
  assert.deepEqual(byLocale["locale used"], {
    "en_US and it_IT give different text": true,
    "the locale that does not exist": "accepted, formatted $1,234.50",
  });

  const refused = runCurrencyFormatter(({ currency }) => {
    if (!currency) throw neither();
    return formatter("$1,234.50");
  });
  assert.match(
    String(refused.reading["locale alone, en_US"]),
    /^not accepted: THROWS: NEITHER_ARGUMENT_DEFINED/,
  );
  assert.match(
    String(refused["locale used"]["en_US and it_IT give different text"]),
    /^not known/,
  );
  const broken = runCurrencyFormatter(({ currency, locale }) => {
    if (!currency && !locale) throw neither();
    if (currency) return formatter("$1,234.50");
    return {
      format: () => {
        throw nsError("ODD", "cannot format");
      },
    };
  });
  assert.equal(
    broken.reading["locale alone, en_US"],
    "accepted, but the formatter does not format the number",
  );
});

test("currency-formatter-locale is inconclusive without a control to compare with", () => {
  const locale = "locale alone, en_US";
  const text = { format: () => "$1,234.50" };
  const failing = runCurrencyFormatter(({ currency }) => {
    if (currency) throw nsError("SSS_INVALID_CURRENCY", "no");
    return text;
  });
  assert.match(String(failing.reading[locale]), /^INCONCLUSIVE, the control/);
  const anything = runCurrencyFormatter(() => text);
  assert.match(String(anything.reading[locale]), /^INCONCLUSIVE, an invented/);
  const denied = runCurrencyFormatter(({ currency }) => {
    if (currency) return text;
    throw nsError("INSUFFICIENT_PERMISSION", "no");
  });
  assert.match(String(denied.reading[locale]), /^INCONCLUSIVE, a permission/);
});

/** Runs workbook-table-column-options with a `createTableColumn` of the caller's choice. */
function runTableColumn(
  createTableColumn: (options: Result) => unknown,
  refuse: string[] = [],
) {
  const workbook = new Proxy({} as Result, {
    get: (_target, key) => {
      if (key === "createTableColumn") return createTableColumn;
      return (options: Result) => {
        if (refuse.includes(String(key))) throw nsError("ODD", String(key));
        return { ...options, madeBy: key };
      };
    },
  });
  return runProbe("workbook-table-column-options", {
    "N/workbook": workbook,
  }) as {
    ConditionalFilter: Record<string, string>;
    cases: Record<string, Record<string, Record<string, unknown>>>;
    reading: Record<string, string>;
    together: Record<string, Result>;
  };
}

/** A stub that checks the options it takes and puts them on the column. */
function tableColumnTaking(taken: string[]) {
  return (options: Result) => {
    const column: Result = { alias: options.datasetColumnAlias };
    for (const name of taken) {
      const value = options[name];
      if (value === undefined) continue;
      const right =
        name === "width"
          ? typeof value === "number"
          : name === "conditionalFormats"
            ? Array.isArray(value) &&
              value.every((item) => item?.madeBy === "createConditionalFormat")
            : typeof (value as Result).madeBy === "string";
      if (!right) throw nsError("SSS_INVALID_TYPE_ARG", `options.${name}`);
      column[name] = value;
    }
    return column;
  };
}

test("workbook-table-column-options tells an option that is taken from one accepted as an invented one is", () => {
  const known = ["sort", "width"];
  const taken = runTableColumn(
    tableColumnTaking([...known, "condition", "conditionalFormats"]),
  );
  for (const name of ["condition", "conditionalFormats", ...known]) {
    assert.match(
      String(taken.reading[name]),
      /^taken: refuses a wrong value \(.*\); is on the column; is read; a valid value is accepted$/,
      name,
    );
  }
  assert.equal(
    taken.ConditionalFilter["rowSelector and columnSelector"],
    "made",
  );
  assert.deepEqual(
    taken.cases.conditionalFormats?.valid?.["an array of one format"],
    {
      accepted: "object",
      onColumn: { conditionalFormats: "an array of 1" },
    },
  );
  assert.deepEqual(taken.together["both valid, a ConditionalFilter"], {
    accepted: "object",
    onColumn: { condition: "object", conditionalFormats: "an array of 1" },
  });
  assert.match(
    String(taken.together["both wrong"]?.refused),
    /^THROWS: SSS_INVALID_TYPE_ARG/,
  );
  // A column is reported by the kind of its members, never serialised.
  assert.doesNotMatch(JSON.stringify(taken), /madeBy/);

  const ignored = runTableColumn(tableColumnTaking(known));
  for (const name of ["condition", "conditionalFormats"]) {
    assert.equal(
      ignored.reading[name],
      "ignored: never read, while sort and width are",
      name,
    );
  }
});

test("workbook-table-column-options says an option is ignored although no ConditionalFilter can be made", () => {
  const { cases, reading } = runTableColumn(
    tableColumnTaking(["sort", "width"]),
    ["createConditionalFilter"],
  );
  assert.equal(
    reading.condition,
    "ignored: never read, while sort and width are; not tried, since it could not be made: a ConditionalFilter",
  );
  assert.equal(cases.condition?.read?.["a string"], false);
});

test("workbook-table-column-options takes a default on the column for no sign", () => {
  const known = tableColumnTaking(["sort", "width"]);
  const { reading } = runTableColumn((options) => ({
    condition: null,
    conditionalFormats: [],
    ...known(options),
  }));
  for (const name of ["condition", "conditionalFormats"]) {
    assert.match(String(reading[name]), /^ignored: never read/, name);
  }
});

test("workbook-table-column-options is inconclusive when nothing can tell, or a value cannot be made", () => {
  const reading = (
    create: (options: Result) => unknown,
    refuse: string[] = [],
  ) => String(runTableColumn(create, refuse).reading.condition);
  assert.match(
    reading(() => ({})),
    /^INCONCLUSIVE, an option it does take/,
  );
  // Every option is read and copied, so the invented one is on the column too.
  assert.match(
    reading((options) => ({ ...options })),
    /^INCONCLUSIVE, an option it does take/,
  );
  assert.match(
    reading(() => {
      throw nsError("ODD", "no");
    }),
    /^INCONCLUSIVE, the control/,
  );
  const known = tableColumnTaking(["sort", "width"]);
  // Copies the plain values without calling a getter, so nothing shows as read.
  const unseen = (options: Result) =>
    known(
      Object.fromEntries(
        Object.entries(Object.getOwnPropertyDescriptors(options)).map(
          ([name, { value }]) => [name, value],
        ),
      ),
    );
  assert.match(reading(unseen), /^no sign that it is taken/);
  assert.match(
    reading(unseen, ["createConditionalFilter"]),
    /^INCONCLUSIVE, no sign/,
  );
  // Fails before it comes to the option, so "not read" shows nothing.
  assert.match(
    reading((options) => {
      const own = Object.getOwnPropertyDescriptor(options, "condition");
      if (own?.get) throw nsError("ODD", "a getter");
      return known(options);
    }),
    /^no sign that it is taken/,
  );
  // A permission error is no sign that an option is checked, but this stub reads it.
  assert.equal(
    reading((options) => {
      if (typeof options.condition === "string") {
        throw nsError("INSUFFICIENT_PERMISSION", "no");
      }
      return known(options);
    }),
    "taken: is read; a valid value is accepted",
  );
});

/** Runs https-post-put-no-body with a `send` of the caller's choice, and lists what it sent. */
async function runPostPut(
  mode: string,
  answer: (options: Result) => unknown,
): Promise<{ result: Record<string, Result>; sent: string[] }> {
  const sent: string[] = [];
  const call = (name: string) => (options: Result) => {
    if (options.url === undefined) {
      throw nsError("SSS_MISSING_REQD_ARGUMENT", "options.url");
    }
    assert.equal(options.url, "https://example.com/");
    assert.deepEqual(
      Object.keys(options).filter((key) => key !== "url" && key !== "body"),
      [],
    );
    sent.push(`${name}${"body" in options ? ` ${options.body}` : ""}`);
    return answer(options);
  };
  const withPromise = (name: string) =>
    Object.assign(call(name), {
      promise: async (options: Result) => call(`${name}.promise`)(options),
    });
  const result = await runProbeAsync(
    "https-post-put-no-body",
    { "N/https": { post: withPromise("post"), put: withPromise("put") } },
    {},
    { send: mode },
  );
  return { result: result as Record<string, Result>, sent };
}

test("https-post-put-no-body sends nothing unless asked, then four requests", async () => {
  const answer = () => ({ body: "SECRET", code: 405 });
  const none = await runPostPut("none", answer);
  assert.deepEqual(none.sent, []);
  for (const name of [
    "https.post",
    "https.post.promise",
    "https.put",
    "https.put.promise",
  ]) {
    assert.deepEqual(none.result[name], {
      "without url (control)": "THROWS: SSS_MISSING_REQD_ARGUMENT: options.url",
    });
  }
  const plain = await runPostPut("plain", answer);
  assert.deepEqual(plain.sent, ["post probe=1", "post", "put probe=1", "put"]);
  assert.deepEqual(plain.result["https.put"], {
    reading: "not refused: the host answered",
    "with a body (control)": "status 405",
    "without body": "status 405",
    "without url (control)": "THROWS: SSS_MISSING_REQD_ARGUMENT: options.url",
  });
  const promise = await runPostPut("promise", answer);
  assert.deepEqual(promise.sent, [
    "post.promise probe=1",
    "post.promise",
    "put.promise probe=1",
    "put.promise",
  ]);
  for (const { result } of [none, plain, promise]) {
    assert.doesNotMatch(JSON.stringify(result), /SECRET/);
  }
});

test("https-post-put-no-body tells a missing argument from a host that does not answer", async () => {
  const reading = async (answer: (options: Result) => unknown) =>
    String((await runPostPut("plain", answer)).result["https.post"]?.reading);
  const refuse = (name: string) => (options: Result) => {
    if (options.body === undefined) throw nsError(name, "options.body");
    return { code: 200 };
  };
  assert.equal(
    await reading(refuse("SSS_MISSING_REQD_ARGUMENT")),
    "refused: a missing argument",
  );
  assert.match(await reading(refuse("ODD")), /^INCONCLUSIVE, no answer/);
  assert.match(
    await reading(() => {
      throw nsError("SSS_REQUEST_TIME_EXCEEDED", "slow");
    }),
    /^INCONCLUSIVE, the control/,
  );
});
