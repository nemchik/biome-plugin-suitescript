# Which members `query.Type` has under 43 transaction, entity and item permissions

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-26
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/query-type-members-more.js](../../../verification/probes/query-type-members-more.js)
- **Contradictions settled:** C-032 (extends [module-enum-entries](module-enum-entries.md) with more of `query.Type`)
- **Issue:** none
- **Type definitions repo:** [query-type-order-release](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/verification/results/query-type-order-release.md) also found that the members depend on the role: it counted 80, 78 and 97 under different roles, and printed only the names that hold `RELEASE` or `ORDER`.

## Test

```js
/**
 * Which other members does `query.Type` have under more permissions?
 * query-type-members found 23 names under 13 transaction permissions that
 * `noInvalidEnumMember` still reports, so the members depend on the role and
 * one role does not show them all. This declares the other transaction types'
 * permissions, and those of the common entities and items.
 *
 * It returns every member whose value is not a custom object's script id (those
 * hold an underscore, a standard record type's does not) and only counts the
 * others. It runs no query. A feature the account has not enabled can still
 * hide a member.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule noInvalidEnumMember
 * @permission LIST_ACCOUNT VIEW
 * @permission LIST_CASE VIEW
 * @permission LIST_CONTACT VIEW
 * @permission LIST_CUSTJOB VIEW
 * @permission LIST_EMPLOYEE VIEW
 * @permission LIST_INBOUNDSHIPMENT VIEW
 * @permission LIST_ITEM VIEW
 * @permission LIST_PARTNER VIEW
 * @permission LIST_VENDOR VIEW
 * @permission TRAN_BINTRNFR VIEW
 * @permission TRAN_BINWKSHT VIEW
 * @permission TRAN_BLANKORD VIEW
 * @permission TRAN_BUILD VIEW
 * @permission TRAN_CARDCHRG VIEW
 * @permission TRAN_CARDRFND VIEW
 * @permission TRAN_CASHRFND VIEW
 * @permission TRAN_CHECK VIEW
 * @permission TRAN_CUSTCHRG VIEW
 * @permission TRAN_CUSTDEP VIEW
 * @permission TRAN_CUSTRFND VIEW
 * @permission TRAN_DEPAPPL VIEW
 * @permission TRAN_DEPOSIT VIEW
 * @permission TRAN_EXPREPT VIEW
 * @permission TRAN_FIND VIEW
 * @permission TRAN_FXREVAL VIEW
 * @permission TRAN_INVADJST VIEW
 * @permission TRAN_INVCOUNT VIEW
 * @permission TRAN_INVDISTR VIEW
 * @permission TRAN_INVTRNFR VIEW
 * @permission TRAN_INVWKSHT VIEW
 * @permission TRAN_OPPRTNTY VIEW
 * @permission TRAN_OWNTRNSF VIEW
 * @permission TRAN_PURCHCON VIEW
 * @permission TRAN_STATCHNG VIEW
 * @permission TRAN_TRANSFER VIEW
 * @permission TRAN_TRNFRORD VIEW
 * @permission TRAN_UNBUILD VIEW
 * @permission TRAN_VENDAUTH VIEW
 * @permission TRAN_VENDCRED VIEW
 * @permission TRAN_VENDPYMT VIEW
 * @permission TRAN_VPREP VIEW
 * @permission TRAN_VPREPAPP VIEW
 * @permission TRAN_WORKORD VIEW
 */
define(["N/query"], (query) => ({
    run() {
        const members = {};
        let custom = 0;
        const names = Object.keys(query.Type).sort();
        for (const name of names) {
            const value = String(query.Type[name]);
            if (value.includes("_")) custom += 1;
            else members[name] = value;
        }
        return { count: names.length, customNotPrinted: custom, members };
    },
}));
```

## Results

```json
{
    "count": 129,
    "customNotPrinted": 0,
    "members": {
        "ACCOUNT": "account",
        "ACCOUNT_PERIOD_ACTIVITY": "accountperiodactivity",
        "ACTIVITY": "activity",
        "ADDRESS_BOOK": "addressbook",
        "AGENT_CONVERSATION": "agentconversation",
        "AGENT_MESSAGE": "agentmessage",
        "ASSEMBLY_BUILD": "assemblybuild",
        "ASSEMBLY_ITEM": "assemblyitem",
        "ASSEMBLY_UNBUILD": "assemblyunbuild",
        "BIN_TRANSFER": "bintransfer",
        "BIN_WORKSHEET": "binworksheet",
        "BLANKET_PURCHASE_ORDER": "blanketpurchaseorder",
        "BUSINESS_EVENTS_PROCESSING_HISTORY": "businesseventsprocessinghistory",
        "CAMPAIGN_EVENT": "campaignevent",
        "CASH_REFUND": "cashrefund",
        "CATEGORY1099MISC": "category1099misc",
        "CHECK": "check",
        "COMMISSION_AUTHORIZATION_LINK": "commissionauthorizationlink",
        "COMPANY_CONTACT_RELATIONSHIP": "companycontactrelationship",
        "COMPANY_PREFERENCE": "companypreference",
        "CONTACT": "contact",
        "CREDIT_CARD_CHARGE": "creditcardcharge",
        "CREDIT_CARD_REFUND": "creditcardrefund",
        "CUSTOMER": "customer",
        "CUSTOMER_CHARGE": "customercharge",
        "CUSTOMER_DEPOSIT": "customerdeposit",
        "CUSTOMER_REFUND": "customerrefund",
        "CUSTOMER_SUBSIDIARY_RELATIONSHIP": "customersubsidiaryrelationship",
        "CUSTOM_LIST": "customlist",
        "CUSTOM_RECORD_TYPE": "customrecordtype",
        "DEPOSIT": "deposit",
        "DEPOSIT_APPLICATION": "depositapplication",
        "DESCRIPTION_ITEM": "descriptionitem",
        "DISCOUNT_ITEM": "discountitem",
        "DUAL": "dual",
        "EMPLOYEE_SUBSIDIARY_RELATIONSHIP": "employeesubsidiaryrelationship",
        "EXPENSE": "expense",
        "EXPENSE_REPORT": "expensereport",
        "FLUX": "flux",
        "GENERALIZED_ITEM": "generalizeditem",
        "INBOUND_SHIPMENT": "inboundshipment",
        "INBOUND_SHIPMENT_LINK": "inboundshipmentlink",
        "INTERCOMPANY_TRANSFER_ORDER": "intercompanytransferorder",
        "INVENTORY_ADJUSTMENT": "inventoryadjustment",
        "INVENTORY_BALANCE": "inventorybalance",
        "INVENTORY_COST_ACCOUNTING": "inventorycostaccounting",
        "INVENTORY_COUNT": "inventorycount",
        "INVENTORY_DISTRIBUTION": "inventorydistribution",
        "INVENTORY_ITEM": "inventoryitem",
        "INVENTORY_NUMBER": "inventorynumber",
        "INVENTORY_STATUS_CHANGE": "inventorystatuschange",
        "INVENTORY_TRANSFER": "inventorytransfer",
        "INVENTORY_WORKSHEET": "inventoryworksheet",
        "INVT_ITEM_PRICE_HISTORY": "invtitempricehistory",
        "ITEM": "item",
        "ITEM_GROUP": "itemgroup",
        "ITEM_LOCATION_CONFIGURATION": "itemlocationconfiguration",
        "JOURNAL_TRANSACTIONS": "journaltransactions",
        "KIT_ITEM": "kititem",
        "LOT_NUMBERED_ASSEMBLY_ITEM": "lotnumberedassemblyitem",
        "LOT_NUMBERED_INVENTORY_ITEM": "lotnumberedinventoryitem",
        "MANUFACTURING_COMPONENT": "manufacturingcomponent",
        "MANUFACTURING_TRANSACTION": "manufacturingtransaction",
        "MANUFACTURING_TRANSACTION_ART_BASE": "manufacturingtransactionartbase",
        "MARKUP_ITEM": "markupitem",
        "NON_INVENTORY_PURCHASE_ITEM": "noninventorypurchaseitem",
        "NON_INVENTORY_RESALE_ITEM": "noninventoryresaleitem",
        "NON_INVENTORY_SALE_ITEM": "noninventorysaleitem",
        "OPPORTUNITIES_AND_ESTIMATES": "opportunitiesandestimates",
        "OPPORTUNITY": "opportunity",
        "ORDERS_AND_RETURNS": "ordersandreturns",
        "OTHER_CHARGE_PURCHASE_ITEM": "otherchargepurchaseitem",
        "OTHER_CHARGE_RESALE_ITEM": "otherchargeresaleitem",
        "OTHER_CHARGE_SALE_ITEM": "otherchargesaleitem",
        "OWNERSHIP_TRANSFER": "ownershiptransfer",
        "PARTNER": "partner",
        "PARTNER_FOR_AUDIENCE_FIELD_VALUES": "partnerforaudiencefieldvalues",
        "PARTNER_SUBSIDIARY_RELATIONSHIP": "partnersubsidiaryrelationship",
        "PAYMENT_ITEM": "paymentitem",
        "PAYMENT_RUN": "paymentrun",
        "POSTING_ACCOUNT_ACTIVITY": "postingaccountactivity",
        "PRICING": "pricing",
        "PRICING_WITH_CUSTOMERS": "pricingwithcustomers",
        "PURCHASE_CONTRACT": "purchasecontract",
        "REALIZED_GAIN_OR_LOSS": "realizedgainorloss",
        "RECEIVABLES": "receivables",
        "RECENT_ACTIVITY": "recentactivity",
        "RECENT_ACTIVITY_STATUS": "recentactivitystatus",
        "RECENT_ACTIVITY_TYPE": "recentactivitytype",
        "RECENT_RECORD": "recentrecord",
        "RECENT_TRANSACTIONS": "recenttransactions",
        "RECENT_TRANSACTIONS_WITHOUT_JOURNAL": "recenttransactionswithoutjournal",
        "ROUNDING_GAIN_OR_LOSS": "roundinggainorloss",
        "SALES_OVERVIEW": "salesoverview",
        "SEARCH_CAMPAIGN": "searchcampaign",
        "SERIALIZED_ASSEMBLY_ITEM": "serializedassemblyitem",
        "SERIALIZED_INVENTORY_ITEM": "serializedinventoryitem",
        "SERVICE_PURCHASE_ITEM": "servicepurchaseitem",
        "SERVICE_RESALE_ITEM": "serviceresaleitem",
        "SERVICE_SALE_ITEM": "servicesaleitem",
        "SITE_CATEGORY": "sitecategory",
        "STATISTICAL_ACCOUNT": "statisticalaccount",
        "SUBTOTAL_ITEM": "subtotalitem",
        "SUITE_AGENT": "suiteagent",
        "SUPPORT_CASE": "supportcase",
        "SYSTEM_NOTE": "systemnote",
        "SYSTEM_NOTE2": "systemnote2",
        "SYSTEM_NOTE_FIELD": "systemnotefield",
        "TAX_ACCT": "taxacct",
        "TOP_SELLING_ITEMS": "topsellingitems",
        "TRANSACTION": "transaction",
        "TRANSACTION_ADDRESSBOOK": "transactionaddressbook",
        "TRANSACTION_BILLING_ADDRESSBOOK": "transactionbillingaddressbook",
        "TRANSACTION_INVENTORY_NUMBER": "transactioninventorynumber",
        "TRANSACTION_PAYEE_ADDRESSBOOK": "transactionpayeeaddressbook",
        "TRANSACTION_RETURN_ADDRESSBOOK": "transactionreturnaddressbook",
        "TRANSACTION_SHIPPING_ADDRESSBOOK": "transactionshippingaddressbook",
        "TRANSACTION_STATUS": "transactionstatus",
        "TRANSFER": "transfer",
        "TRANSFER_ORDER": "transferorder",
        "UN_REALIZED_GAIN_OR_LOSS": "unrealizedgainorloss",
        "VENDOR": "vendor",
        "VENDOR_CREDIT": "vendorcredit",
        "VENDOR_PAYMENT": "vendorpayment",
        "VENDOR_PREPAYMENT": "vendorprepayment",
        "VENDOR_PREPAYMENT_APPLICATION": "vendorprepaymentapplication",
        "VENDOR_RETURN_AUTHORIZATION": "vendorreturnauthorization",
        "VENDOR_SUBSIDIARY_RELATIONSHIP": "vendorsubsidiaryrelationship",
        "WORK_ORDER": "workorder"
    }
}
```

Permissions (the level the probe's execution role held of each key it declared, read in the host):

```json
{
    "LIST_ACCOUNT": "VIEW",
    "LIST_CASE": "VIEW",
    "LIST_CONTACT": "VIEW",
    "LIST_CUSTJOB": "VIEW",
    "LIST_EMPLOYEE": "VIEW",
    "LIST_INBOUNDSHIPMENT": "VIEW",
    "LIST_ITEM": "VIEW",
    "LIST_PARTNER": "VIEW",
    "LIST_VENDOR": "VIEW",
    "TRAN_BINTRNFR": "VIEW",
    "TRAN_BINWKSHT": "VIEW",
    "TRAN_BLANKORD": "VIEW",
    "TRAN_BUILD": "VIEW",
    "TRAN_CARDCHRG": "VIEW",
    "TRAN_CARDRFND": "VIEW",
    "TRAN_CASHRFND": "VIEW",
    "TRAN_CHECK": "VIEW",
    "TRAN_CUSTCHRG": "VIEW",
    "TRAN_CUSTDEP": "VIEW",
    "TRAN_CUSTRFND": "VIEW",
    "TRAN_DEPAPPL": "VIEW",
    "TRAN_DEPOSIT": "VIEW",
    "TRAN_EXPREPT": "VIEW",
    "TRAN_FIND": "VIEW",
    "TRAN_FXREVAL": "VIEW",
    "TRAN_INVADJST": "VIEW",
    "TRAN_INVCOUNT": "VIEW",
    "TRAN_INVDISTR": "VIEW",
    "TRAN_INVTRNFR": "VIEW",
    "TRAN_INVWKSHT": "VIEW",
    "TRAN_OPPRTNTY": "VIEW",
    "TRAN_OWNTRNSF": "VIEW",
    "TRAN_PURCHCON": "VIEW",
    "TRAN_STATCHNG": "VIEW",
    "TRAN_TRANSFER": "VIEW",
    "TRAN_TRNFRORD": "VIEW",
    "TRAN_UNBUILD": "VIEW",
    "TRAN_VENDAUTH": "VIEW",
    "TRAN_VENDCRED": "VIEW",
    "TRAN_VENDPYMT": "VIEW",
    "TRAN_VPREP": "VIEW",
    "TRAN_VPREPAPP": "VIEW",
    "TRAN_WORKORD": "VIEW"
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
        "after": 5000,
        "before": 5000
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

**Against the type definitions** (`@hitc/netsuite-types` 2026.2.11): the enum had 129 members, none of them withheld. No value differs for a name both have. The type definitions lack 87 of the 129. [module-enum-entries](module-enum-entries.md) had already seen nine of those and [query-type-members](query-type-members.md) ten others, so this run adds 68 names, among them `WORK_ORDER`, `VENDOR_PAYMENT`, `INVENTORY_ITEM` and `EXPENSE_REPORT`. [Oracle's `query.Type` page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510878994.html) lists none of the 87 either, so they exist at runtime and are undocumented there. The probe only read the enum: no query was run on any of them.

**One role does not show every member.** This run lacks 19 of the 60 members of query-type-members, such as `SALES_ORDER` and `INVOICE`, whose permissions it does not declare. That run lacks 88 of these 129. The two probes share one permission, `TRAN_FIND`. So the three pages together are not a complete list either: [query-type-members-administrator](query-type-members-administrator.md) has 103 names that neither they nor the type definitions have. Oracle's page says that the account and its enabled features also decide which members are available, which was not tested.

**`record.Type` is not a reliable guide to the names.** `query.Type` has `SERVICE_SALE_ITEM`, `SERVICE_PURCHASE_ITEM` and `SERVICE_RESALE_ITEM` here and no `SERVICE_ITEM`, and it has `INTERCOMPANY_TRANSFER_ORDER`, where [`record.Type`](record-type-members.md) has `SERVICE_ITEM` and `INTER_COMPANY_TRANSFER_ORDER`.

It ran in a RESTlet, in one account.

## Decision

The members of `query.Type` change with the role's permissions, as the runs show, and with the account and its enabled features, as [Oracle's page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510878994.html) says and no run tested. No fixed list is right everywhere, so [`noInvalidEnumMember`](../../rules/noInvalidEnumMember.md) does not check that enum ([ADR 0005](../../adr/0005-guessing-rules-are-in-no-preset.md)), and the names above are not enum-member gaps in `scripts/typings-gaps.ts`. [query-type-members-administrator](query-type-members-administrator.md) has a longer list, read as Administrator. Whether to report the names to the type definitions project is for the maintainer to decide.

There is no `query-type-members-more.expect.json`: the output depends on the role, and can change with the account and the release.
