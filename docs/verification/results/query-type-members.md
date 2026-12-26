# `query.Type.SALES_ORDER` and `ORDERS_AND_RETURNS` exist, and which members `query.Type` has under 13 transaction permissions

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-26
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/query-type-members.js](../../../verification/probes/query-type-members.js)
- **Contradictions settled:** C-032 (extends [module-enum-entries](module-enum-entries.md) with more of `query.Type`)
- **Issue:** none
- **Type definitions repo:** [query-type-order-release](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/verification/results/query-type-order-release.md) also found that the members depend on the role: it counted 80, 78 and 97 under different roles. It printed only the names that hold `RELEASE` or `ORDER`, which in the run with 97 were `ORDERS_AND_RETURNS` and `SALES_ORDER`.

## Test

```js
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
```

## Results

```json
{
    "query on a made-up type": "THROWS: INVALID_SEARCH_TYPE: Invalid search type: notarecordtype",
    "query on query.Type.ORDERS_AND_RETURNS": "ran, 0 rows",
    "query on query.Type.SALES_ORDER": "ran, 0 rows",
    "query on query.Type.TRANSACTION": "ran, 0 rows",
    "query.Type": {
        "count": 60,
        "customNotPrinted": 0,
        "members": {
            "ACTIVITY": "activity",
            "ADDRESS_BOOK": "addressbook",
            "ADV_INTERCOMPANY_JOURNAL_ENTRY": "advintercompanyjournalentry",
            "AGENT_CONVERSATION": "agentconversation",
            "AGENT_MESSAGE": "agentmessage",
            "BILL_RUN": "billrun",
            "BILL_RUN_SCHEDULE": "billrunschedule",
            "BUSINESS_EVENTS_PROCESSING_HISTORY": "businesseventsprocessinghistory",
            "CAMPAIGN_EVENT": "campaignevent",
            "CASH_SALE": "cashsale",
            "COMMISSION_AUTHORIZATION_LINK": "commissionauthorizationlink",
            "COMPANY_PREFERENCE": "companypreference",
            "CREDIT_MEMO": "creditmemo",
            "CUSTOMER_PAYMENT": "customerpayment",
            "CUSTOM_LIST": "customlist",
            "CUSTOM_RECORD_TYPE": "customrecordtype",
            "DUAL": "dual",
            "ESTIMATE": "estimate",
            "FLUX": "flux",
            "INVOICE": "invoice",
            "ITEM_FULFILLMENT": "itemfulfillment",
            "ITEM_RECEIPT": "itemreceipt",
            "JOURNAL_ENTRY": "journalentry",
            "JOURNAL_TRANSACTIONS": "journaltransactions",
            "MANUFACTURING_COMPONENT": "manufacturingcomponent",
            "MANUFACTURING_TRANSACTION": "manufacturingtransaction",
            "MANUFACTURING_TRANSACTION_ART_BASE": "manufacturingtransactionartbase",
            "OPPORTUNITIES_AND_ESTIMATES": "opportunitiesandestimates",
            "ORDERS_AND_RETURNS": "ordersandreturns",
            "PURCHASE_ORDER": "purchaseorder",
            "RECEIVABLES": "receivables",
            "RECENT_ACTIVITY": "recentactivity",
            "RECENT_ACTIVITY_STATUS": "recentactivitystatus",
            "RECENT_ACTIVITY_TYPE": "recentactivitytype",
            "RECENT_RECORD": "recentrecord",
            "RECENT_TRANSACTIONS": "recenttransactions",
            "RECENT_TRANSACTIONS_WITHOUT_JOURNAL": "recenttransactionswithoutjournal",
            "RETURN_AUTHORIZATION": "returnauthorization",
            "SALES_ORDER": "salesorder",
            "SALES_OVERVIEW": "salesoverview",
            "SEARCH_CAMPAIGN": "searchcampaign",
            "SHIPPING_PACKAGE": "shippingpackage",
            "SITE_CATEGORY": "sitecategory",
            "STATISTICAL_JOURNAL_ENTRY": "statisticaljournalentry",
            "STATISTICAL_SCHEDULE": "statisticalschedule",
            "SUITE_AGENT": "suiteagent",
            "SYSTEM_NOTE": "systemnote",
            "SYSTEM_NOTE2": "systemnote2",
            "SYSTEM_NOTE_FIELD": "systemnotefield",
            "TOP_SELLING_ITEMS": "topsellingitems",
            "TRACKING_NUMBER": "trackingnumber",
            "TRANSACTION": "transaction",
            "TRANSACTION_ADDRESSBOOK": "transactionaddressbook",
            "TRANSACTION_BILLING_ADDRESSBOOK": "transactionbillingaddressbook",
            "TRANSACTION_INVENTORY_NUMBER": "transactioninventorynumber",
            "TRANSACTION_PAYEE_ADDRESSBOOK": "transactionpayeeaddressbook",
            "TRANSACTION_RETURN_ADDRESSBOOK": "transactionreturnaddressbook",
            "TRANSACTION_SHIPPING_ADDRESSBOOK": "transactionshippingaddressbook",
            "TRANSACTION_STATUS": "transactionstatus",
            "VENDOR_BILL": "vendorbill"
        }
    },
    "query.Type.NOT_A_MEMBER": "undefined",
    "query.Type.ORDERS_AND_RETURNS": "ordersandreturns",
    "query.Type.SALES_ORDER": "salesorder",
    "query.Type.TRANSACTION": "transaction"
}
```

Permissions (the level the probe's execution role held of each key it declared, read in the host):

```json
{
    "TRAN_CASHSALE": "VIEW",
    "TRAN_CUSTCRED": "VIEW",
    "TRAN_CUSTINVC": "VIEW",
    "TRAN_CUSTPYMT": "VIEW",
    "TRAN_ESTIMATE": "VIEW",
    "TRAN_FIND": "VIEW",
    "TRAN_ITEMRCPT": "VIEW",
    "TRAN_ITEMSHIP": "VIEW",
    "TRAN_JOURNAL": "VIEW",
    "TRAN_PURCHORD": "VIEW",
    "TRAN_RTNAUTH": "VIEW",
    "TRAN_SALESORD": "VIEW",
    "TRAN_VENDBILL": "VIEW"
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4990,
        "before": 5000
    },
    "RESTlet host": {
        "after": 4970,
        "before": 5000
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

**`SALES_ORDER` and `ORDERS_AND_RETURNS` are real members.** Their values are `salesorder` and `ordersandreturns`, and a query on each ran. It asked for an internal id of 0, so its 0 rows say that NetSuite accepted the type and the `id` column, and nothing about reading records. The controls: a query on `TRANSACTION`, which the type definitions list, ran too, `query.Type.NOT_A_MEMBER` is `undefined`, and a query on a made-up type threw `INVALID_SEARCH_TYPE`.

**Against the type definitions** (`@hitc/netsuite-types` 2026.2.11): the enum had 60 members, none of them withheld. No value differs for a name both have. The type definitions lack 32 of the 60. [module-enum-entries](module-enum-entries.md) had already seen nine of those, so `noInvalidEnumMember` still reported the other 23 in 2.1.3, among them `SALES_ORDER`, `INVOICE`, `PURCHASE_ORDER` and `JOURNAL_ENTRY`. Only `SALES_ORDER` and `ORDERS_AND_RETURNS` of the 23 were used in a query; the others were only read from the enum. [Oracle's `query.Type` page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510878994.html) lists none of the 32 either, so they exist at runtime and are undocumented there.

**The members depend on the role.** module-enum-entries read 28 members in a probe that declares no permission, and this one, with 13 transaction permissions, has members that it lacks, such as `TRANSACTION`. Oracle's page says the same and more: "Depending on your account, role, and enabled features, some of these values may not be available." No run tested the account or its features. So a name missing from this output may still exist: [query-type-members-more](query-type-members-more.md) has 88 members that are not here, and an Administrator had 461 ([query-type-members-administrator](query-type-members-administrator.md)).

It ran in a RESTlet, in one account.

## Decision

The members of `query.Type` change with the role's permissions, as the runs show, and with the account and its enabled features, as [Oracle's page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510878994.html) says and no run tested. No fixed list is right everywhere, so [`noInvalidEnumMember`](../../rules/noInvalidEnumMember.md) does not check that enum ([ADR 0005](../../adr/0005-guessing-rules-are-in-no-preset.md)), and the names above are not enum-member gaps in `scripts/typings-gaps.ts`. [query-type-members-administrator](query-type-members-administrator.md) has a longer list, read as Administrator. Whether to report the names to the type definitions project is for the maintainer to decide.

There is no `query-type-members.expect.json`: the output depends on the role, and can change with the account and the release.
