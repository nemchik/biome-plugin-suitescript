/**
 * What does `runtime.getCurrentUser().getPermission` return for a record type's
 * name, such as `customer`, in place of a permission key? The OWASP skill's
 * access control sample (references/04-access-control.md, Example 8) passes a
 * record type from the request. A custom record's script id gave NONE without
 * an error, even to a role that held it at FULL (package guide, The scratch
 * area); a standard record type was never passed.
 *
 * It runs under an execution role that holds Customers (LIST_CUSTJOB) at VIEW.
 * The controls: that key, which must read VIEW, a key the role does not hold,
 * which must read NONE, a made-up name, and a customer search, which shows
 * that the role can read customers whatever the name returns. It reports
 * levels by name and no customer.
 *
 * No rule or contradiction yet, so it is marked as tooling, as suiteql-syntax is.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @tooling
 * @permission LIST_CUSTJOB VIEW
 */
define(["N/record", "N/runtime", "N/search"], (record, runtime, search) => ({
  run() {
    const levels = Object.entries(runtime.Permission);
    const user = runtime.getCurrentUser();
    const level = (name) => {
      try {
        const got = user.getPermission({ name });
        const known = levels.find(([, value]) => value === got);
        return known ? known[0] : `not a level: ${typeof got}`;
      } catch (e) {
        return `THROWS: ${e.name}: ${e.message}`;
      }
    };
    const result = {
      "CUSTOMER, upper case": level("CUSTOMER"),
      "control: a made-up name": level("ssv_no_such_permission"),
      "control: LIST_CUSTJOB, held at VIEW": level("LIST_CUSTJOB"),
      "control: TRAN_SALESORD, not held": level("TRAN_SALESORD"),
      "custjob, the key without its prefix": level("custjob"),
      "customer (record.Type.CUSTOMER)": level(record.Type.CUSTOMER),
      "list_custjob, the key in lower case": level("list_custjob"),
      "salesorder, a type not held": level(record.Type.SALES_ORDER),
    };
    try {
      result["control: the role can search customers"] =
        search
          .create({ columns: ["internalid"], type: search.Type.CUSTOMER })
          .run()
          .getRange({ end: 1, start: 0 }).length === 1;
    } catch (e) {
      result["control: the role can search customers"] =
        `THROWS: ${e.name}: ${e.message}`;
    }
    return result;
  },
}));
