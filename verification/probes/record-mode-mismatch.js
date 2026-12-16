/**
 * Do dynamic-mode sublist calls fail on a standard-mode record, and standard
 * ones on a dynamic-mode record? `noMixedRecordMode` is built only if a probe
 * shows the mismatch fails (spec #192, user story 73). A journal entry has a
 * `line` sublist with a free-text `memo` column, so each call needs no other
 * record. Each record is created in memory and never saved, so nothing is
 * written; `record.create` needs the record's `CREATE` permission even with
 * nothing saved (package guide, Permissions), which makes this a writing
 * probe. A mode-matched call is the control for each mismatched one.
 * A setter returns the record for chaining, and a serialised record carries
 * internal ids the output scrubber does not catch, so only plain values are
 * returned: a record becomes "returned the record", any other object its
 * type (#228).
 *
 * No rule or contradiction yet: #234 builds `noMixedRecordMode` from it.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @permission TRAN_JOURNAL CREATE
 * @tooling
 */
define(["N/record"], (record) => ({
  run() {
    const result = {};
    const records = [];
    // Never return a Record or another platform object: only plain values.
    const plain = (value) => {
      if (value === undefined) return "ok";
      if (records.includes(value)) return "returned the record";
      if (value !== null && typeof value === "object") {
        return `returned ${Object.prototype.toString.call(value)}`;
      }
      return value;
    };
    const t = (key, fn) => {
      try {
        result[key] = plain(fn());
      } catch (e) {
        result[key] = `THROWS: ${e.name}: ${e.message}`;
      }
    };
    result.engine = {
      graal: typeof Graal,
      guess:
        typeof Object.prototype.toSource === "function"
          ? "2.0"
          : typeof Promise === "function"
            ? "2.1"
            : "unknown",
      promise: typeof Promise,
      toSource: typeof Object.prototype.toSource,
    };
    const line = { sublistId: "line" };
    const memo = { fieldId: "memo", sublistId: "line" };

    let standard;
    t("standard: record.create", () => {
      standard = record.create({ isDynamic: false, type: "journalentry" });
      records.push(standard);
      return `isDynamic ${standard.isDynamic}`;
    });
    if (standard) {
      t("standard: setSublistValue (matched)", () =>
        standard.setSublistValue({ ...memo, line: 0, value: "a" }),
      );
      t("standard: insertLine (matched)", () =>
        standard.insertLine({ ...line, line: 1 }),
      );
      t("standard: getSublistValue (matched)", () =>
        standard.getSublistValue({ ...memo, line: 0 }),
      );
      t("standard: selectNewLine", () => standard.selectNewLine(line));
      t("standard: selectLine", () =>
        standard.selectLine({ ...line, line: 0 }),
      );
      t("standard: setCurrentSublistValue", () =>
        standard.setCurrentSublistValue({ ...memo, value: "b" }),
      );
      t("standard: getCurrentSublistValue", () =>
        standard.getCurrentSublistValue(memo),
      );
      t("standard: commitLine", () => standard.commitLine(line));
      t("standard: cancelLine", () => standard.cancelLine(line));
      t("standard: line count after", () => standard.getLineCount(line));
    }

    let dynamic;
    t("dynamic: record.create", () => {
      dynamic = record.create({ isDynamic: true, type: "journalentry" });
      records.push(dynamic);
      return `isDynamic ${dynamic.isDynamic}`;
    });
    if (dynamic) {
      t("dynamic: selectNewLine (matched)", () => dynamic.selectNewLine(line));
      t("dynamic: setCurrentSublistValue (matched)", () =>
        dynamic.setCurrentSublistValue({ ...memo, value: "a" }),
      );
      t("dynamic: getCurrentSublistValue (matched)", () =>
        dynamic.getCurrentSublistValue(memo),
      );
      t("dynamic: setSublistValue", () =>
        dynamic.setSublistValue({ ...memo, line: 0, value: "b" }),
      );
      t("dynamic: insertLine", () => dynamic.insertLine({ ...line, line: 0 }));
      t("dynamic: getSublistValue", () =>
        dynamic.getSublistValue({ ...memo, line: 0 }),
      );
      t("dynamic: line count after", () => dynamic.getLineCount(line));
    }
    return result;
  },
}));
