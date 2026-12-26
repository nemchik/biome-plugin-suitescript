/**
 * Do `query.Type.SALES_ORDER` and `query.Type.ORDERS_AND_RETURNS` exist, and
 * do they work as the type of a query? `noInvalidEnumMember` reports both,
 * since neither the type definitions (@hitc/netsuite-types 2026.2.11) nor
 * module-enum-entries has them. That probe declares no permission, and which
 * members `query.Type` has depends on the role. A probe of the type
 * definitions project listed both under a role with transaction permissions,
 * without their values and without using them.
 *
 * It declares the permissions of lookup-fields-transaction-types, so it needs
 * no new execution role. It returns every member whose value is not a custom
 * object's script id (those hold an underscore, a standard record type's does
 * not) and only counts the others: the results page compares the list with the
 * type definitions. Each query asks for an internal id of 0, so it returns no
 * record. Controls: a member the type definitions have, a member that does not
 * exist and a made-up type.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule noInvalidEnumMember
 * @permission TRAN_CASHSALE VIEW
 * @permission TRAN_CUSTCRED VIEW
 * @permission TRAN_CUSTINVC VIEW
 * @permission TRAN_CUSTPYMT VIEW
 * @permission TRAN_ESTIMATE VIEW
 * @permission TRAN_FIND VIEW
 * @permission TRAN_ITEMRCPT VIEW
 * @permission TRAN_ITEMSHIP VIEW
 * @permission TRAN_JOURNAL VIEW
 * @permission TRAN_PURCHORD VIEW
 * @permission TRAN_RTNAUTH VIEW
 * @permission TRAN_SALESORD VIEW
 * @permission TRAN_VENDBILL VIEW
 */
define(["N/query"], (query) => ({
  run() {
    const result = {};
    const t = (key, fn) => {
      try {
        result[key] = fn();
      } catch (e) {
        result[key] = `THROWS: ${e.name}: ${e.message}`;
      }
    };
    const rowsFor = (type) => {
      const q = query.create({ type });
      q.columns = [q.createColumn({ fieldId: "id" })];
      q.condition = q.createCondition({
        fieldId: "id",
        operator: query.Operator.EQUAL,
        values: [0],
      });
      return `ran, ${q.run().results.length} rows`;
    };
    const names = ["SALES_ORDER", "ORDERS_AND_RETURNS"];
    for (const name of [...names, "TRANSACTION", "NOT_A_MEMBER"]) {
      t(`query.Type.${name}`, () => String(query.Type[name]));
    }
    for (const name of [...names, "TRANSACTION"]) {
      t(`query on query.Type.${name}`, () => rowsFor(query.Type[name]));
    }
    t("query on a made-up type", () => rowsFor("notarecordtype"));
    t("query.Type", () => {
      const members = {};
      let custom = 0;
      for (const name of Object.keys(query.Type).sort()) {
        const value = String(query.Type[name]);
        if (value.includes("_")) custom += 1;
        else members[name] = value;
      }
      return {
        count: Object.keys(query.Type).length,
        customNotPrinted: custom,
        members,
      };
    });
    return result;
  },
}));
