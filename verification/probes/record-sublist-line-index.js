/**
 * Are 2.1 sublist lines numbered from 0, and what does a read past either end
 * do? SuiteScript 1.0 counted lines from 1, so a converted loop from 1 to
 * `<= getLineCount()` reads one past the last line; `findSublistLineWithValue`
 * returns -1 when nothing matches, so `> 0` misses line 0. The rules
 * `noOneBasedSublistLoop` and `noFindLineGreaterThanZero` (#217) rest on
 * documentation only, and C-036 asks whether the read past the last line
 * throws.
 *
 * A journal entry is built in memory in standard and in dynamic mode with one
 * `line` whose `memo` is set, and never saved, so nothing is written.
 * `record.create` needs the record's `CREATE` permission even with nothing
 * saved (package guide, Permissions), which makes this a writing probe. The
 * dynamic line needs an account to commit, so the probe reads active account
 * ids with SuiteQL under Accounts (`LIST_ACCOUNT`) VIEW, and returns none.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @permission TRAN_JOURNAL CREATE
 * @permission LIST_ACCOUNT VIEW
 * @contradiction C-036
 * @rule noOneBasedSublistLoop
 * @rule noFindLineGreaterThanZero
 */
define(["N/query", "N/record"], (query, record) => ({
  run() {
    const result = {};
    const t = (key, fn) => {
      try {
        const value = fn();
        result[key] = value === undefined ? "undefined" : value;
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
    const line = { sublistId: "line" };
    const memo = { fieldId: "memo", sublistId: "line" };
    const value = "ssv line zero";
    const reads = (label, rec) => {
      t(`${label}: getLineCount`, () => rec.getLineCount(line));
      for (const index of [0, 1, -1]) {
        t(`${label}: getSublistValue line ${index}`, () =>
          rec.getSublistValue({ ...memo, line: index }),
        );
      }
      t(`${label}: findSublistLineWithValue (first line's value)`, () =>
        rec.findSublistLineWithValue({ ...memo, value }),
      );
      t(`${label}: findSublistLineWithValue (missing value)`, () =>
        rec.findSublistLineWithValue({ ...memo, value: "ssv no such memo" }),
      );
    };

    let standard;
    t("standard: build", () => {
      standard = record.create({ isDynamic: false, type: "journalentry" });
      standard.setSublistValue({ ...memo, line: 0, value });
      return "ok";
    });
    if (standard) reads("standard", standard);

    // commitLine needs an account on a journal line (USER_ERROR without one at
    // 2026.2, #228), so the line takes the first active account that commits.
    // Account ids are looked up here and never returned.
    let accounts = [];
    t("dynamic: active accounts found", () => {
      accounts = query
        .runSuiteQL({
          query:
            "SELECT a.id FROM account a WHERE a.isinactive = 'F' FETCH FIRST 20 ROWS ONLY",
        })
        .asMappedResults()
        .map((row) => row.id);
      return accounts.length;
    });
    let dynamic;
    t("dynamic: build", () => {
      dynamic = record.create({ isDynamic: true, type: "journalentry" });
      dynamic.selectNewLine(line);
      dynamic.setCurrentSublistValue({ ...memo, value });
      return "ok";
    });
    if (dynamic) {
      t("dynamic: commitLine", () => {
        let last = "no account to try";
        for (const [tried, account] of accounts.entries()) {
          try {
            dynamic.setCurrentSublistValue({
              fieldId: "account",
              sublistId: "line",
              value: account,
            });
            dynamic.commitLine(line);
            return tried === 0 ? "ok" : `ok after ${tried} other accounts`;
          } catch (e) {
            last = `${e.name}: ${e.message}`;
          }
        }
        return `THROWS (every account): ${last}`;
      });
      reads("dynamic", dynamic);
    }
    return result;
  },
}));
