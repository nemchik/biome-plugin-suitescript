import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";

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
): Result {
  let deps: string[] = [];
  let factory: Fn | undefined;
  const source = readFileSync(join(probesDir, `${slug}.js`), "utf8");
  runInNewContext(source, {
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
    JSON.stringify((probe.run as (...args: unknown[]) => Result)({}, context)),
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
