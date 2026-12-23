/**
 * Which body fields does `record.submitFields` save on a sales order and on a
 * purchase order (#323)? `noRecordLoadForFieldUpdate` offers it in place of
 * `load`, `setValue` and `save`. submit-fields-transaction-body showed on an
 * estimate that it saves `trandate` and `shippingcost`, though Oracle's records
 * reference marks both `nlapiSubmitField: false`; every field asked here but
 * `memo` is marked that way too.
 *
 * WRITES. One run creates ONE order of `--param type`, runs the cases on it and
 * deletes it in a `finally`. The order has one line, a non-inventory item, so it
 * commits no stock, and a sales order is asked for as Pending Approval. User event
 * scripts and workflows on orders run as for any save.
 *
 * It changes no record but its own. It borrows an entity that already has such an
 * order (a customer already at the customer stage, so that the order cannot move
 * it there), an item, a location and, if the entity gives none, a subsidiary, all
 * found by query. The last modified dates of the entity and the item are read
 * before and after, and a difference is reported. Nothing is saved when the
 * e-mail, fax, print or card authorization box or a payment method reads back as set,
 * or when the line would create a purchase order of its own (drop shipment, special order).
 *
 * FINDING A LEFTOVER. The memo holds "suitescript-verify probe, delete me": search
 * transactions for a memo containing it. The order also has a fixed external id,
 * one per type, which NetSuite keeps unique, so two leftovers of a type cannot
 * exist. The probe looks for it first and creates nothing when it finds one or
 * cannot look. It deletes only the order whose id its own save returned or, when
 * that save threw, the one whose memo holds this run's prefix.
 *
 * CASES. Each submits, loads the order again and compares, so no verdict rests on a
 * return value, and any other watched field that changed is reported. Controls:
 * `memo`, which should be saved; `load`, `setValue` and `save` of the fields
 * `submitFields` did not save, which shows whether the order can hold them at all;
 * a made-up field and the calculated `total`, which should not be saved. The fields
 * are asked together first, then one by one while time remains. A refused case is
 * tried once more with `ignoreMandatoryFields`. No order is begun after 12 s and no
 * case after 24 s, so that the delete has time.
 *
 * NOT ASKED, on purpose: `orderstatus`, `approvalstatus` and `supervisorapproval`
 * (approval releases the order to other processes), `tobeemailed` (sends mail),
 * `entity`, `subsidiary` and `currency` (other people's records), and custom fields.
 *
 * It prints its own dates, amounts and texts only. A chosen list value is "another
 * option", and digits, custom field ids, quoted text and subsidiary names in an
 * error are masked. A script's error can say anything: read the output before it
 * goes on a page.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @param type ^(salesorder|purchaseorder)$
 * @permission TRAN_SALESORD FULL
 * @permission TRAN_PURCHORD FULL
 * @permission TRAN_FIND VIEW
 * @permission LIST_CUSTJOB VIEW
 * @permission LIST_VENDOR VIEW
 * @permission LIST_ITEM VIEW
 * @permission LIST_SHIPITEM VIEW
 * @permission LIST_SUBSIDIARY VIEW
 * @permission LIST_LOCATION VIEW
 * @permission LIST_DEPARTMENT VIEW
 * @permission LIST_CLASS VIEW
 * @timeout 45
 * @rule noRecordLoadForFieldUpdate
 */
define(["N/query", "N/record", "N/search"], (query, record, search) => ({
  run({ type }, { scratch }) {
    const started = Date.now();
    const CREATE_MS = 12000;
    const CASES_MS = 24000;
    const late = (limit) => Date.now() - started > limit;
    const MARK = "suitescript-verify probe, delete me";
    const FIND_IT = `search transactions for a memo containing "${MARK}"`;
    const EXTERNAL_ID = `suitescript-verify-submit-fields-${type}`;
    const memo = `${scratch.prefix}${MARK}`;
    const SALES = type === "salesorder";
    const CODE = SALES ? "SalesOrd" : "PurchOrd";
    const ENTITY = SALES ? "customer" : "vendor";
    /** The fields asked, the most used ones first, and their kinds. A list, to keep the order. */
    const FIELDS = Object.fromEntries(
      SALES
        ? [
            ["trandate", "date"],
            ["otherrefnum", "text"],
            ["location", "select"],
            ["department", "select"],
            ["class", "select"],
            ["shipdate", "date"],
            ["terms", "select"],
            ["shippingcost", "number"],
            ["shipmethod", "select"],
            ["shipcomplete", "checkbox"],
            ["message", "text"],
            ["fob", "text"],
            ["handlingcost", "number"],
          ]
        : [
            ["trandate", "date"],
            ["duedate", "date"],
            ["otherrefnum", "text"],
            ["location", "select"],
            ["department", "select"],
            ["class", "select"],
            ["shipdate", "date"],
            ["terms", "select"],
            ["shipmethod", "select"],
            ["message", "text"],
            ["fob", "text"],
          ],
    );
    const KINDS = {
      memo: "text",
      status: "text",
      total: "number",
      ...FIELDS,
    };
    const MADE_UP = "ssv_no_such_field";

    const result = {};
    const refusal = (e) =>
      `THROWS: ${e?.name}: ${String(e?.message)
        .split(memo)
        .join("<memo>")
        .replace(/(["'])(.*?)\1/g, (all, _quote, text) =>
          Object.hasOwn(KINDS, text) || text === MADE_UP ? all : "<text>",
        )
        .replace(
          /\bcust(?:body|col|entity|item|record|script)\w+/gi,
          "<custom>",
        )
        .replace(/(\bsubsidiary:?\s).*/i, "$1<rest of the message>")
        .replace(/\d+/g, "<N>")
        .slice(0, 300)}`;
    const t = (key, fn) => {
      try {
        result[key] = fn();
      } catch (e) {
        result[key] = refusal(e);
      }
    };
    const rows = (sql, params = []) =>
      query.runSuiteQL({ params, query: sql }).asMappedResults();
    const idsOf = (sql, params) => rows(sql, params).map((row) => row.id);
    const isEmpty = (value) =>
      value === undefined || value === null || value === "";

    /** The orders with this probe's external id: none, or one. */
    const ownOrders = () => {
      try {
        return search
          .create({
            columns: ["internalid"],
            filters: [
              ["externalid", "anyof", EXTERNAL_ID],
              "and",
              ["mainline", "is", "T"],
            ],
            type,
          })
          .run()
          .getRange({ end: 2, start: 0 })
          .map((found) => found.id);
      } catch {
        return idsOf(
          "SELECT t.id AS id FROM transaction t WHERE t.externalid = ?",
          [EXTERNAL_ID],
        );
      }
    };

    let leftovers;
    try {
      leftovers = ownOrders().length;
    } catch (e) {
      result["not run"] =
        `nothing was created: could not look for a leftover: ${refusal(e)}`;
      return result;
    }
    if (leftovers > 0) {
      result["not run"] =
        `nothing was created: an order of an earlier run is still there. Delete it by hand (${FIND_IT}), then run again.`;
      return result;
    }
    result["leftover orders before"] = leftovers;

    // Records to borrow.
    const marks = (list) => list.map(() => "?").join(", ");
    const active =
      ENTITY === "customer"
        ? "FROM customer e WHERE e.isinactive = 'F' AND e.searchstage = 'Customer'"
        : "FROM vendor e WHERE e.isinactive = 'F'";
    let entities = [];
    t("entities to try", () => {
      const recent = [
        ...new Set(
          idsOf(
            "SELECT t.entity AS id FROM transaction t WHERE t.type = ? AND t.entity IS NOT NULL AND ROWNUM <= 30",
            [CODE],
          ),
        ),
      ];
      if (recent.length > 0) {
        entities = idsOf(
          `SELECT e.id AS id ${active} AND e.id IN (${marks(recent)}) AND ROWNUM <= 4`,
          recent,
        );
      }
      const known = entities.length;
      if (known === 0) {
        entities = idsOf(`SELECT e.id AS id ${active} AND ROWNUM <= 4`);
      }
      return `${entities.length}${known > 0 ? ", which have such an order" : ""}`;
    });
    let locations = [];
    t("locations found", () => {
      locations = rows(
        "SELECT l.id AS id, l.subsidiary AS subsidiary FROM location l WHERE l.isinactive = 'F' AND ROWNUM <= 200",
      );
      return locations.length;
    });
    const SUBTYPES = [SALES ? "Sale" : "Purchase", "Resale"];
    /** Non-inventory items for the subsidiary, or any if they cannot be searched by it. */
    const itemsFor = (subsidiary) => {
      const filters = [
        ["type", "anyof", "NonInvtPart"],
        "and",
        ["subtype", "anyof", ...SUBTYPES],
        "and",
        ["isinactive", "is", "F"],
      ];
      if (!isEmpty(subsidiary)) {
        filters.push("and", ["subsidiary", "anyof", subsidiary]);
      }
      try {
        const found = search
          .create({ columns: ["internalid"], filters, type: "item" })
          .run()
          .getRange({ end: 6, start: 0 })
          .map((item) => item.id);
        if (found.length > 0) return found;
      } catch (e) {
        result["item search"] = refusal(e);
      }
      return idsOf(
        "SELECT i.id AS id FROM item i WHERE i.isinactive = 'F' AND i.itemtype = 'NonInvtPart' AND i.subtype IN (?, ?) AND ROWNUM <= 6",
        SUBTYPES,
      );
    };
    const modified = (recordType, id, column) => {
      try {
        return JSON.stringify(
          search.lookupFields({ columns: [column], id, type: recordType }),
        );
      } catch (e) {
        return `not readable: ${e?.name}`;
      }
    };
    const borrowedState = ({ entity, item }) => ({
      entity: modified(ENTITY, entity, "lastmodifieddate"),
      item: modified("item", item, "modified"),
    });

    // Values: one form per kind, so that a set and a read value compare.
    const day = (daysAhead) => {
      const now = new Date();
      return new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + daysAhead,
      );
    };
    const pad = (part) => String(part).padStart(2, "0");
    const plain = (kind, value) => {
      if (isEmpty(value)) return "empty";
      if (kind === "date") {
        return typeof value.getFullYear === "function"
          ? `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
          : `not a date: ${typeof value}`;
      }
      if (kind === "number") return Number(value);
      if (kind === "checkbox") return value === true || value === "T";
      return String(value);
    };
    /** Each list field's first options, read while the order is built. */
    const options = {};
    let turn = 0;
    /** A value the field does not hold now, or undefined when it has none to offer. */
    const nextValue = (field, now) => {
      turn += 1;
      const kind = KINDS[field];
      if (kind === "select") {
        return options[field]?.find((value) => String(value) !== now);
      }
      if (kind === "date") {
        return day(field === "trandate" ? -10 - turn : 10 + turn);
      }
      if (kind === "number") return (Number(now) || 0) + 1;
      if (kind === "checkbox") return now !== true;
      return field === "memo" ? `${memo} ${turn}` : `ssv ${turn}`;
    };

    /** Builds the order without saving it. Throws when it should not be saved. */
    const build = (entity) => {
      const notes = {};
      const rec = record.create({ isDynamic: true, type });
      /** Sets a field the order can do without, and notes what became of it. */
      const optional = (label, fieldId, value) => {
        try {
          rec.setValue({ fieldId, value });
          notes[label] = "set";
        } catch (e) {
          notes[label] = refusal(e);
        }
      };
      rec.setValue({ fieldId: "entity", value: entity });
      let subsidiary = rec.getValue({ fieldId: "subsidiary" });
      notes.subsidiary = "the entity's";
      if (isEmpty(subsidiary)) {
        notes.subsidiary = "none, and none found";
        try {
          subsidiary = idsOf(
            "SELECT s.id AS id FROM subsidiary s WHERE s.isinactive = 'F' AND s.iselimination = 'F' AND ROWNUM <= 1",
          )[0];
          if (!isEmpty(subsidiary)) {
            optional("subsidiary", "subsidiary", subsidiary);
          }
        } catch (e) {
          notes.subsidiary = refusal(e);
        }
      }
      rec.setValue({ fieldId: "externalid", value: EXTERNAL_ID });
      rec.setValue({ fieldId: "trandate", value: day(-10) });
      if (SALES) optional("Pending Approval", "orderstatus", "A");
      notes.location = "the entity's or the form's";
      if (isEmpty(rec.getValue({ fieldId: "location" }))) {
        const fits = locations.find(
          (location) =>
            isEmpty(subsidiary) ||
            String(location.subsidiary)
              .split(/\D+/)
              .includes(String(subsidiary)),
        );
        if (fits) optional("location", "location", fits.id);
        else notes.location = "none found for the subsidiary";
      }

      let item;
      const refusedItems = [];
      for (const candidate of itemsFor(subsidiary)) {
        try {
          rec.selectNewLine({ sublistId: "item" });
          for (const [fieldId, value] of [
            ["item", candidate],
            ["quantity", 1],
            ["rate", 1],
            ["amount", 1],
          ]) {
            rec.setCurrentSublistValue({ fieldId, sublistId: "item", value });
          }
          if (SALES) {
            let creates;
            try {
              creates = rec.getCurrentSublistValue({
                fieldId: "createpo",
                sublistId: "item",
              });
            } catch {
              // No such column: the account has neither feature.
            }
            if (!isEmpty(creates)) {
              throw new Error("the line would create a purchase order");
            }
          }
          rec.commitLine({ sublistId: "item" });
          item = candidate;
          break;
        } catch (e) {
          refusedItems.push(refusal(e));
          try {
            rec.cancelLine({ sublistId: "item" });
          } catch {
            // Nothing was selected.
          }
        }
      }
      if (refusedItems.length > 0) notes["items refused"] = refusedItems;
      result["order as built"] = notes;
      if (item === undefined || rec.getLineCount({ sublistId: "item" }) !== 1) {
        throw new Error("no line with a non-inventory item, nothing was saved");
      }

      for (const [field, kind] of Object.entries(FIELDS)) {
        if (kind !== "select") continue;
        try {
          options[field] = rec
            .getField({ fieldId: field })
            .getSelectOptions({})
            .map((option) => option.value)
            .filter((value) => Number(value) > 0)
            .slice(0, 5);
        } catch {
          options[field] = [];
        }
      }
      // Last, since the entity sets some of these from its own preferences.
      rec.setValue({ fieldId: "memo", value: memo });
      const held = (fieldId) => {
        try {
          return rec.getValue({ fieldId });
        } catch {
          return undefined; // Not a field of this order, so it holds nothing.
        }
      };
      const off = (fieldId, blank) => {
        const isOn = () => ![false, "F"].includes(held(fieldId) || false);
        if (isOn()) rec.setValue({ fieldId, value: blank });
        if (isOn()) throw new Error(`${fieldId} stayed on, nothing was saved`);
      };
      if (SALES) {
        for (const fieldId of ["paymentoption", "creditcard", "paymentmethod"])
          off(fieldId, "");
        off("getauth", false);
      }
      for (const fieldId of ["tobeemailed", "tobefaxed", "tobeprinted"])
        off(fieldId, false);
      if (rec.getValue({ fieldId: "memo" }) !== memo) {
        throw new Error("the memo did not hold, nothing was saved");
      }
      return { item, rec };
    };

    let id;
    /** True from the moment a save starts until it is known to have stored nothing. */
    let mayExist = false;
    /**
     * This run's order when its save threw: a script that fails after the save
     * leaves it stored. An order is ours only with this run's prefix in its memo.
     */
    const savedAnyway = () => {
      for (const found of ownOrders()) {
        const held = search.lookupFields({
          columns: ["memo"],
          id: found,
          type,
        })?.memo;
        if (String(held).includes(scratch.prefix)) return found;
        throw new Error("an order with the external id has another memo");
      }
      // By the exact memo too, in case the external id was not stored. This can be
      // slow on many orders, so it is asked only here, after a save that threw.
      return idsOf(
        "SELECT t.id AS id FROM transaction t WHERE t.type = ? AND t.memo = ? AND ROWNUM <= 1",
        [CODE, memo],
      )[0];
    };

    let borrowed;
    let borrowedBefore;
    const runCases = () => {
      const read = () => {
        const rec = record.load({ id, type });
        const present = rec.getFields();
        const state = {};
        for (const [field, kind] of Object.entries(KINDS)) {
          if (present.includes(field)) {
            state[field] = plain(kind, rec.getValue({ fieldId: field }));
          }
        }
        try {
          const madeUp = rec.getValue({ fieldId: MADE_UP });
          if (!isEmpty(madeUp)) state[MADE_UP] = String(madeUp);
        } catch {
          // Not a field, as expected.
        }
        return state;
      };
      const shown = (field, value) => {
        if (KINDS[field] === "select" && value !== "empty") return "an option";
        return typeof value === "string"
          ? value.split(memo).join("<memo>")
          : value;
      };
      /** From one value to another, without the value of a list. */
      const step = (field, from, to) =>
        KINDS[field] === "select" && from !== "empty" && to !== "empty"
          ? "one option to another"
          : `${shown(field, from)} to ${shown(field, to)}`;
      let state = read();
      const asked = Object.keys(FIELDS).filter((field) =>
        Object.hasOwn(state, field),
      );
      result["as created"] = Object.fromEntries(
        Object.entries(state).map(([field, value]) => [
          field,
          shown(field, value),
        ]),
      );
      result["not on the order, so not asked"] = Object.keys(FIELDS).filter(
        (field) => !asked.includes(field),
      );

      /** Runs one change, then says from a fresh load what became of each field. */
      const change = (values, write) => {
        if (late(CASES_MS)) return "SKIPPED: out of time";
        const before = state;
        const out = {};
        try {
          write({});
          out.call = "returned";
        } catch (e) {
          out.call = refusal(e);
          try {
            write({ ignoreMandatoryFields: true });
            out["call with ignoreMandatoryFields"] = "returned";
          } catch (again) {
            out["call with ignoreMandatoryFields"] = refusal(again);
          }
        }
        state = read();
        for (const field of Object.keys({ ...before, ...state, ...values })) {
          const from = before[field] ?? "absent";
          const to = state[field] ?? "absent";
          if (!Object.hasOwn(values, field)) {
            if (from !== to) {
              out[field] =
                `changed without being asked: ${step(field, from, to)}`;
            }
            continue;
          }
          const wanted = plain(KINDS[field], values[field]);
          if (to === wanted) {
            out[field] = `saved: ${step(field, from, to)}`;
          } else if (from !== to) {
            out[field] = `changed, but not as asked: ${step(field, from, to)}`;
          } else {
            out[field] = `not saved: still ${shown(field, to)}`;
          }
        }
        return out;
      };
      const submit = (values) =>
        change(values, (given) =>
          record.submitFields({ id, options: given, type, values }),
        );
      const saved = (outcome, field) =>
        String(outcome?.[field]).startsWith("saved");
      const valuesFor = (fields) => {
        const values = {};
        for (const field of fields) {
          const value = nextValue(field, state[field]);
          if (value !== undefined) values[field] = value;
        }
        return values;
      };

      t("submitFields memo (control)", () => submit(valuesFor(["memo"])));

      // A new shipping method can reset the shipping cost, so it goes alone.
      const together = valuesFor(asked.filter((f) => f !== "shipmethod"));
      const noValue = asked.filter(
        (field) =>
          KINDS[field] === "select" &&
          !options[field]?.some((value) => String(value) !== state[field]),
      );
      result["no other option to choose, so not asked"] = noValue;
      const ALL = "submitFields, the fields together";
      t(ALL, () => submit(together));

      const unsaved = Object.keys(together).filter(
        (field) => !saved(result[ALL], field),
      );
      const fallback = unsaved.length > 0 ? unsaved : ["trandate"];
      t("load, setValue and save (control)", () => {
        const values = valuesFor(fallback);
        const refused = {};
        const out = change(values, (given) => {
          const rec = record.load({ id, type });
          for (const [fieldId, value] of Object.entries(values)) {
            try {
              rec.setValue({ fieldId, value });
            } catch (e) {
              refused[fieldId] = refusal(e);
            }
          }
          rec.save(given);
        });
        return Object.keys(refused).length > 0
          ? { ...out, "setValue refused": refused }
          : out;
      });
      t("submitFields, a made-up field (control)", () =>
        submit({ [MADE_UP]: "ssv" }),
      );
      t("submitFields total, a calculated field (control)", () =>
        submit(valuesFor(["total"])),
      );

      // One by one: the shipping method and what failed together come first.
      const queue = [
        ...new Set(["shipmethod", ...unsaved, ...Object.keys(FIELDS)]),
      ].filter((field) => asked.includes(field) && !noValue.includes(field));
      const skipped = [];
      for (const field of queue) {
        if (late(CASES_MS)) skipped.push(field);
        else
          t(`submitFields ${field}, alone`, () => submit(valuesFor([field])));
      }
      result["not asked alone, out of time"] = skipped;
    };

    /** Deletes this run's order. Never throws, and never deletes another. */
    const cleanUp = () => {
      const byHand = `delete it by hand: ${FIND_IT}`;
      if (id === undefined && mayExist) {
        try {
          id = savedAnyway();
        } catch (e) {
          result["order deleted"] =
            `UNKNOWN, a save threw and it could not be checked. If there is an order, ${byHand}. ${refusal(e)}`;
          return;
        }
      }
      if (id === undefined) {
        result["order deleted"] = "nothing to delete, no order was stored";
        t("leftover orders after", () => ownOrders().length);
        return;
      }
      const failures = [];
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          record.delete({ id, type });
          result["order deleted"] = true;
          break;
        } catch (e) {
          failures.push(refusal(e));
        }
      }
      if (failures.length > 0) result["refused deletes"] = failures;
      try {
        const left = ownOrders().length;
        result["leftover orders after"] = left;
        // Not found is no proof when it was not found while it existed.
        const findable = result["found by its external id"] === true;
        if (left > 0 || (failures.length === 2 && !findable)) {
          result["order deleted"] = `NO, ${byHand}`;
        } else if (failures.length === 2) {
          result["order deleted"] =
            `each delete threw, but the order is not found any more. To be sure, ${FIND_IT}`;
        }
      } catch (e) {
        result["leftover orders after"] = refusal(e);
        if (failures.length === 2) result["order deleted"] = `NO, ${byHand}`;
      }
    };

    const attempts = [];
    try {
      for (const entity of entities) {
        if (late(CREATE_MS)) break;
        try {
          const { item, rec } = build(entity);
          borrowed = { entity, item };
          borrowedBefore = borrowedState(borrowed);
          mayExist = true;
          id = rec.save({ ignoreMandatoryFields: true }) || undefined;
          if (id === undefined) throw new Error("the save returned no id");
        } catch (e) {
          attempts.push(refusal(e));
          // If this throws, no other order is begun and cleanUp looks again.
          if (mayExist) id = savedAnyway();
          mayExist = id !== undefined;
        }
        if (id !== undefined) break;
      }
      result["order created"] =
        id === undefined
          ? "no, so no case ran"
          : attempts.length > 0
            ? "yes, after the refusals listed"
            : true;
      if (id !== undefined) {
        t("found by its external id", () => ownOrders().length === 1);
        runCases();
      }
    } catch (e) {
      result["stopped early"] = refusal(e);
    } finally {
      if (attempts.length > 0) result["refused attempts to create"] = attempts;
      cleanUp();
    }

    if (borrowed) {
      t("borrowed records after", () => {
        const after = borrowedState(borrowed);
        return Object.fromEntries(
          Object.entries(after).map(([name, value]) => [
            name,
            value.startsWith("not readable")
              ? value
              : value === borrowedBefore[name]
                ? "unchanged"
                : "its last modified date changed",
          ]),
        );
      });
    }
    result.seconds = Math.round((Date.now() - started) / 1000);
    return result;
  },
}));
