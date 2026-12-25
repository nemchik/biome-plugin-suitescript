/**
 * Does a dynamic-mode address subrecord need `commit()` before its line is
 * committed and the customer saved? The upgrade skill says subrecords have no
 * `commit` in SuiteScript 2.1; suitescript-1-methods showed a dynamic-mode one
 * has it, and not what it does. Oracle's pages and the type definitions
 * document neither.
 *
 * WRITES. One run creates ONE customer with one address, runs the cases on it
 * and deletes it in a `finally`, its addresses with it. It changes no record but
 * its own: a customer has a subsidiary, which it only names, and has no e-mail
 * address or login, so nothing is mailed. User event scripts and workflows on
 * customers run as for any save, and the account's customer numbering may use up
 * a number.
 *
 * FINDING A LEFTOVER. The company name holds "suitescript-verify probe, delete
 * me", and the customer has a fixed external id, which NetSuite keeps unique, so
 * two leftovers cannot exist. The probe looks for it first and creates nothing
 * when it finds one or cannot look. It deletes only the customer whose id its own
 * save returned or, when that save threw, the one whose company name holds this
 * run's prefix.
 *
 * CASES. Each loads the customer in dynamic mode, sets an address, saves, loads
 * it again and compares the address with what was set. Cases 0 and 1 add a line
 * without and with `commit()`; 2 and 3 edit the first address the same two ways.
 * Controls: the first address is set in standard mode, which has no `commit`, and
 * case 4 calls `commit()` but not `commitLine`. No case starts after 27 s;
 * `next from` gives the number to run again with, `--param from=<number>` (0 the
 * first time), so a slow run costs no deploy.
 *
 * It prints counts, booleans and its own made-up address texts, never an id.
 * Digits, quoted text and subsidiary names in an error are masked, but a
 * script's error can say anything: read the output before it goes on a page.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @param from ^[0-4]$
 * @rule noSubrecordCommit
 * @permission LIST_CUSTJOB FULL
 * @permission LIST_SUBSIDIARY VIEW
 * @timeout 45
 */
define(["N/query", "N/record", "N/search"], (query, record, search) => ({
  run({ from }, { scratch }) {
    const started = Date.now();
    const CREATE_MS = 15000;
    const CASES_MS = 27000;
    const late = (limit) => Date.now() - started > limit;
    const type = "customer";
    const sublistId = "addressbook";
    const SUBRECORD = { fieldId: "addressbookaddress", sublistId };
    const MARK = "suitescript-verify probe, delete me";
    const FIND_IT = `search customers for a company name containing "${MARK}"`;
    const EXTERNAL_ID = "suitescript-verify-address-commit";
    const companyname = `${scratch.prefix}${MARK}`;
    const result = {};
    const refusal = (e) =>
      `THROWS: ${e?.name}: ${String(e?.message)
        .split(scratch.prefix)
        .join("<prefix>")
        .replace(/(["'])(.*?)\1/g, "<text>")
        .replace(/\bcust(?:body|entity|item|record|script)\w+/gi, "<custom>")
        .replace(/(\bsubsidiary:?\s).*/i, "$1<rest of the message>")
        .replace(/\d+/g, "<N>")
        .slice(0, 300)}`;
    const isEmpty = (value) =>
      value === undefined || value === null || value === "";

    const idsOf = (sql, params = []) =>
      query
        .runSuiteQL({ params, query: sql })
        .asMappedResults()
        .map((row) => row.id);
    /** The customers with this probe's external id: none, or one. */
    const ownCustomers = () => {
      try {
        return idsOf(
          "SELECT c.id AS id FROM customer c WHERE c.externalid = ?",
          [EXTERNAL_ID],
        );
      } catch {
        return search
          .create({
            columns: ["internalid"],
            filters: [["externalid", "anyof", EXTERNAL_ID]],
            type,
          })
          .run()
          .getRange({ end: 2, start: 0 })
          .map((found) => found.id);
      }
    };

    try {
      if (ownCustomers().length > 0) {
        result["not run"] =
          `nothing was created: a customer of an earlier run is still there. Delete it by hand (${FIND_IT}), then run again.`;
        return result;
      }
    } catch (e) {
      result["not run"] =
        `nothing was created: could not look for a leftover: ${refusal(e)}`;
      return result;
    }

    let subsidiaries = [];
    try {
      subsidiaries = idsOf(
        "SELECT s.id AS id FROM subsidiary s WHERE s.isinactive = 'F' AND s.iselimination = 'F' AND ROWNUM <= 2",
      );
    } catch (e) {
      // An account without subsidiaries needs none.
      result["subsidiary query"] = refusal(e);
    }

    const FIRST = { addr1: "ssv first street", city: "ssv first city" };
    const setAddress = (address, values) => {
      for (const [fieldId, value] of Object.entries(values)) {
        address.setValue({ fieldId, value });
      }
    };

    let id;
    /** True from the moment a save starts until it is known to have stored nothing. */
    let mayExist = false;

    /** Builds the customer without saving it. Throws when it should not be saved. */
    const build = ({ named, subsidiary }) => {
      const rec = record.create({ type });
      const optional = (fieldId, value) => {
        try {
          rec.setValue({ fieldId, value });
        } catch (e) {
          result[`optional ${fieldId}`] = refusal(e);
        }
      };
      rec.setValue({ fieldId: "isperson", value: "F" });
      rec.setValue({ fieldId: "companyname", value: companyname });
      rec.setValue({ fieldId: "externalid", value: EXTERNAL_ID });
      if (named) {
        // Names it itself, so the account's numbering is left alone if it can be.
        optional("autoname", false);
        optional("entityid", companyname);
      }
      if (!isEmpty(subsidiary)) optional("subsidiary", subsidiary);
      rec.setSublistValue({
        fieldId: "label",
        line: 0,
        sublistId,
        value: "ssv first",
      });
      setAddress(rec.getSublistSubrecord({ ...SUBRECORD, line: 0 }), {
        country: "US",
        ...FIRST,
      });
      if (rec.getValue({ fieldId: "companyname" }) !== companyname) {
        throw new Error("the company name did not hold, nothing was saved");
      }
      if (!isEmpty(rec.getValue({ fieldId: "email" }))) {
        throw new Error("an e-mail address was filled in, nothing was saved");
      }
      if ([true, "T"].includes(rec.getValue({ fieldId: "giveaccess" }))) {
        throw new Error("a login was switched on, nothing was saved");
      }
      return rec;
    };

    /** This run's customer when its save threw, which a script can cause after it was stored. */
    const savedAnyway = () => {
      const [found] = ownCustomers();
      if (found === undefined) {
        // By the exact name too, in case the external id was not stored.
        return idsOf(
          "SELECT c.id AS id FROM customer c WHERE c.companyname = ? AND ROWNUM <= 1",
          [companyname],
        )[0];
      }
      const held = search.lookupFields({
        columns: ["companyname"],
        id: found,
        type,
      })?.companyname;
      if (String(held).includes(scratch.prefix)) return found;
      throw new Error("a customer with the external id has another name");
    };

    /** Every address as saved, read from a fresh standard-mode load. */
    const saved = () => {
      const rec = record.load({ id, type });
      const count = rec.getLineCount({ sublistId });
      return Array.from({ length: count }, (_, line) => {
        const address = rec.getSublistSubrecord({ ...SUBRECORD, line });
        return {
          addr1: address.getValue({ fieldId: "addr1" }) || "empty",
          city: address.getValue({ fieldId: "city" }) || "empty",
        };
      });
    };

    const CASES = [
      { commit: false, key: "0: new line, no commit()" },
      { commit: true, key: "1: new line, commit()" },
      { commit: false, edit: true, key: "2: edited line, no commit()" },
      { commit: true, edit: true, key: "3: edited line, commit()" },
      {
        commit: true,
        key: "4: new line, commit() but no commitLine (control)",
        noLine: true,
      },
    ];
    const runCase = ({ commit, edit, noLine }, number) => {
      const out = {};
      const wanted = {
        addr1: `ssv street of case ${number}`,
        city: `ssv city of case ${number}`,
      };
      const before = saved();
      // The first address is told by its position, since a case changes its texts.
      const rec = record.load({ id, isDynamic: true, type });
      if (edit) rec.selectLine({ line: 0, sublistId });
      else rec.selectNewLine({ sublistId });
      const address = rec.getCurrentSublistSubrecord(SUBRECORD);
      if (!edit) address.setValue({ fieldId: "country", value: "US" });
      setAddress(address, wanted);
      if (commit) {
        const returned = address.commit();
        out["commit() returned"] = returned === null ? "null" : typeof returned;
      }
      if (!noLine) rec.commitLine({ sublistId });
      rec.save({ ignoreMandatoryFields: true });
      const after = saved();
      out["lines before and after"] = [before.length, after.length];
      out["address saved"] = after.some(
        (line) => line.addr1 === wanted.addr1 && line.city === wanted.city,
      );
      // Only this probe's customer is read, so these are the texts it set.
      out["addresses after"] = after;
      return out;
    };

    const runCases = () => {
      try {
        const lines = saved();
        result["first address saved in standard mode (control)"] =
          lines.length === 1 &&
          lines[0].addr1 === FIRST.addr1 &&
          lines[0].city === FIRST.city;
      } catch (e) {
        result["first address saved in standard mode (control)"] = refusal(e);
      }
      for (let number = Number(from); number < CASES.length; number += 1) {
        if (late(CASES_MS)) {
          result["next from"] = number;
          return;
        }
        const { key } = CASES[number];
        try {
          result[key] = runCase(CASES[number], number);
        } catch (e) {
          result[key] = refusal(e);
        }
      }
      result["next from"] = "none, every case ran";
    };

    /** Deletes this run's customer. Never throws, and never deletes another. */
    const cleanUp = () => {
      const byHand = `delete it by hand: ${FIND_IT}`;
      const KEY = "customer deleted";
      if (id === undefined && mayExist) {
        try {
          id = savedAnyway();
        } catch (e) {
          result[KEY] =
            `UNKNOWN, a save threw and it could not be checked. If there is a customer, ${byHand}. ${refusal(e)}`;
          return;
        }
      }
      if (id === undefined) {
        result[KEY] = "nothing to delete, no customer was stored";
        return;
      }
      const failures = [];
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          record.delete({ id, type });
          break;
        } catch (e) {
          failures.push(refusal(e));
        }
      }
      if (failures.length > 0) result["refused deletes"] = failures;
      result[KEY] = failures.length < 2 ? true : `NO, ${byHand}`;
      try {
        const left = ownCustomers().length;
        result["leftover customers after"] = left;
        if (left > 0) result[KEY] = `NO, ${byHand}`;
      } catch (e) {
        result["leftover customers after"] = refusal(e);
      }
    };

    const refused = [];
    try {
      const [first, second] = subsidiaries;
      const plans = [
        { named: true, subsidiary: first },
        { named: false, subsidiary: first },
      ];
      if (second !== undefined) plans.push({ named: true, subsidiary: second });
      for (const plan of plans) {
        if (late(CREATE_MS)) break;
        try {
          const rec = build(plan);
          mayExist = true;
          id = rec.save({ ignoreMandatoryFields: true }) || undefined;
          if (id === undefined) throw new Error("the save returned no id");
        } catch (e) {
          refused.push(refusal(e));
          // If this throws, no other customer is begun and cleanUp looks again.
          if (mayExist) id = savedAnyway();
          mayExist = id !== undefined;
        }
        if (id !== undefined) break;
      }
      result["customer created"] = id !== undefined;
      if (id !== undefined) {
        try {
          result["found by its external id"] = ownCustomers().length === 1;
        } catch (e) {
          result["found by its external id"] = refusal(e);
        }
        runCases();
      }
    } catch (e) {
      result["stopped early"] = refusal(e);
    } finally {
      if (refused.length > 0) result["refused attempts to create"] = refused;
      cleanUp();
    }
    result.seconds = Math.round((Date.now() - started) / 1000);
    return result;
  },
}));
