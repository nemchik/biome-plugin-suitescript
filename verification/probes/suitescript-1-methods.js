/**
 * Are the SuiteScript 1.0 method names `noSuiteScript1Api` reports undefined
 * on the 2.1 objects, and does `.commit()` or `.cancel()` on a subrecord
 * throw? The upgrade skill maps each 1.0 method to a 2.1 one or to "no
 * equivalent" (references/object-mapping.json, unmapped-apis.md) and says
 * subrecords have no `commit` or `cancel` (breaking-changes.md, "13.
 * Subrecord Scripting"); the type definitions declare none of them. Neither
 * claim had been run (#216's `noSubrecordCommit` is marked unverified).
 *
 * For each 2.1 object it lists which of the 1.0 names exist (`present`), out
 * of how many it checked, rather than one key per name. A customer is the
 * record: it has the `addressbook` sublist whose `addressbookaddress` field is
 * a subrecord. Each record is created in memory and never saved, so nothing
 * is written; `record.create` needs the record's `CREATE` permission even with
 * nothing saved (package guide, Permissions), which makes this a writing
 * probe.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @permission LIST_CUSTJOB CREATE
 * @rule noSuiteScript1Api
 */
define(["N/error", "N/record", "N/runtime", "N/search", "N/ui/serverWidget"], (
  error,
  record,
  runtime,
  search,
  serverWidget,
) => ({
  run() {
    const result = {};
    const t = (key, fn) => {
      try {
        const value = fn();
        result[key] = value === undefined ? "ok" : value;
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
    // The names noSuiteScript1Api reports, grouped by the 1.0 object they came from.
    const recordNames = [
      "commitLineItem",
      "createCurrentLineItemSubrecord",
      "createSubrecord",
      "editCurrentLineItemSubrecord",
      "editSubrecord",
      "findLineItemValue",
      "getAllLineItemFields",
      "getCurrentLineItemValue",
      "getDateTimeValue",
      "getFieldText",
      "getFieldValue",
      "getFieldValues",
      "getLineItemCount",
      "getLineItemField",
      "getLineItemText",
      "getLineItemValue",
      "getMatrixCount",
      "insertLineItem",
      "removeLineItem",
      "selectLineItem",
      "selectNewLineItem",
      "setCurrentLineItemValue",
      "setDateTimeValue",
      "setFieldText",
      "setFieldValue",
      "setLineItemValue",
      "viewSubrecord",
    ];
    const searchNames = [
      "deleteSearch",
      "forEachResult",
      "getFilterExpression",
      "getSearchType",
      "runSearch",
      "saveSearch",
      "setFilterExpression",
      "setRedirectURLToSearch",
      "setRedirectURLToSearchResults",
    ];
    const fieldNames = [
      "setBreakType",
      "setDisplaySize",
      "setDisplayType",
      "setLayoutType",
      "setLinkText",
      "setMandatory",
      "setRichTextHeight",
      "setRichTextWidth",
    ];
    const formNames = [
      "addSubList",
      "addSubTab",
      "getAllSubLists",
      "getSubList",
    ];
    const errorNames = [
      "getCode",
      "getDetails",
      "getInternalId",
      "getStackTrace",
      "getUserEvent",
    ];
    const runtimeNames = [
      "getExecutionContext",
      "getQueueCount",
      "getRoleCenter",
      "getSessionObject",
      "setSessionObject",
    ];
    const present = (object, names) => ({
      checked: names.length,
      present: names.filter((name) => object[name] !== undefined),
    });

    let customer;
    t("record.create customer (not saved)", () => {
      customer = record.create({ isDynamic: false, type: "customer" });
    });
    if (customer) t("Record", () => present(customer, recordNames));
    t("Search", () =>
      present(
        search.create({ columns: ["internalid"], type: "customer" }),
        searchNames,
      ),
    );
    t("serverWidget Form and Field", () => {
      const form = serverWidget.createForm({ title: "probe" });
      const field = form.addField({
        id: "custpage_probe",
        label: "Probe",
        type: serverWidget.FieldType.TEXT,
      });
      return {
        field: present(field, fieldNames),
        form: present(form, formNames),
      };
    });
    t("SuiteScriptError", () =>
      present(error.create({ message: "m", name: "SSV_PROBE" }), errorNames),
    );
    t("runtime", () => ({
      module: present(runtime, runtimeNames),
      script: present(runtime.getCurrentScript(), runtimeNames),
      session: present(runtime.getCurrentSession(), runtimeNames),
      user: present(runtime.getCurrentUser(), runtimeNames),
    }));

    // Subrecords: standard mode through the sublist, dynamic mode through the current line.
    const subrecordCalls = (sub, label) => {
      t(`${label}: typeof commit, cancel`, () => ({
        cancel: typeof sub.cancel,
        commit: typeof sub.commit,
      }));
      t(`${label}: commit()`, () => sub.commit());
      t(`${label}: cancel()`, () => sub.cancel());
    };
    if (customer) {
      let sub;
      t("standard: getSublistSubrecord addressbookaddress", () => {
        sub = customer.getSublistSubrecord({
          fieldId: "addressbookaddress",
          line: 0,
          sublistId: "addressbook",
        });
      });
      if (sub) subrecordCalls(sub, "standard subrecord");
    }
    let dynamic;
    t("record.create customer, dynamic (not saved)", () => {
      dynamic = record.create({ isDynamic: true, type: "customer" });
    });
    if (dynamic) {
      let sub;
      t("dynamic: getCurrentSublistSubrecord addressbookaddress", () => {
        dynamic.selectNewLine({ sublistId: "addressbook" });
        sub = dynamic.getCurrentSublistSubrecord({
          fieldId: "addressbookaddress",
          sublistId: "addressbook",
        });
      });
      if (sub) subrecordCalls(sub, "dynamic subrecord");
    }
    return result;
  },
}));
