# `record.Type` members at run time, against the type definitions

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-17
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/record-type-members.js](../../../verification/probes/record-type-members.js)
- **Contradictions settled:** none
- **Issue:** [#237](https://github.com/nemchik/biome-plugin-suitescript/issues/237), [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)

A legacy codebase dry run (#237) met `noInvalidEnumMember` on `record.Type.SCRIPT`, which the type definitions (@hitc/netsuite-types 2026.2.11, `N/record.d.ts`, 330 members in `enum Type`) do not list. The probe lists every member at run time so the comparison covers the whole enum. The account preference "Execute SuiteScript 2.x Server Scripts as" was 2.0 with "Execute SuiteScript 2.0 Server Scripts as 2.1" unchecked; the probe is tagged 2.1.

## Test

```js
/**
 * Does `record.Type.SCRIPT` exist at run time, and which `record.Type`
 * members exist that the type definitions lack? A legacy codebase dry run
 * (#237) met `noInvalidEnumMember` on `record.Type.SCRIPT`, which the type
 * definitions (@hitc/netsuite-types 2026.2.11, N/record.d.ts, 330 members in
 * `enum Type`) do not list; they list the script types' own members
 * (`CLIENT_SCRIPT`, `SCHEDULED_SCRIPT` and the like) only.
 *
 * It returns every own key of `record.Type` with its value, sorted, so one run
 * settles SCRIPT and any other member the type definitions miss: the results
 * page compares the list with the installed type definitions, never the probe
 * at run time. Read-only, no permission; the values are record type names,
 * not ids.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @rule noInvalidEnumMember
 */
define(["N/record"], (record) => ({
    run() {
        const result = {};
        const t = (key, fn) => {
            try {
                result[key] = fn();
            } catch (e) {
                result[key] = `THROWS: ${e.name}: ${e.message}`;
            }
        };
        t("typeof record.Type.SCRIPT", () => typeof record.Type.SCRIPT);
        t("record.Type.SCRIPT", () => String(record.Type.SCRIPT));
        t("record.Type member count", () => Object.keys(record.Type).length);
        t("record.Type", () => {
            const members = {};
            for (const key of Object.keys(record.Type).sort()) {
                members[key] = String(record.Type[key]);
            }
            return members;
        });
        return result;
    },
}));
```

## Results

```json
{
    "record.Type": {
        "ACCOUNT": "account",
        "ACCOUNTING_BOOK": "accountingbook",
        "ACCOUNTING_CONTEXT": "accountingcontext",
        "ACCOUNTING_PERIOD": "accountingperiod",
        "ADV_INTER_COMPANY_JOURNAL_ENTRY": "advintercompanyjournalentry",
        "ALLCLOSE_TEMPLATE": "allclosetemplate",
        "ALLOCATION_SCHEDULE": "allocationschedule",
        "AMORTIZATION_SCHEDULE": "amortizationschedule",
        "AMORTIZATION_TEMPLATE": "amortizationtemplate",
        "ANALYTICAL_IMPACT": "analyticalimpact",
        "ASSEMBLY_BUILD": "assemblybuild",
        "ASSEMBLY_ITEM": "assemblyitem",
        "ASSEMBLY_UNBUILD": "assemblyunbuild",
        "AS_CHARGED_PROJECT_REVENUE_RULE": "aschargedprojectrevenuerule",
        "AUTOMATED_CLEARING_HOUSE": "automatedclearinghouse",
        "BALANCE_TRX_BY_SEGMENTS": "balancetrxbysegments",
        "BANKING_STATEMENT": "bankingstatement",
        "BANKING_TRANSACTION": "bankingtransaction",
        "BANK_REC_SUGGESTION": "bankrecsuggestion",
        "BILLING_ACCOUNT": "billingaccount",
        "BILLING_CLASS": "billingclass",
        "BILLING_RATE_CARD": "billingratecard",
        "BILLING_REVENUE_EVENT": "billingrevenueevent",
        "BILLING_SCHEDULE": "billingschedule",
        "BIN": "bin",
        "BIN_TRANSFER": "bintransfer",
        "BIN_WORKSHEET": "binworksheet",
        "BLANKET_PURCHASE_ORDER": "blanketpurchaseorder",
        "BOM": "bom",
        "BOM_REVISION": "bomrevision",
        "BONUS": "bonus",
        "BONUS_TYPE": "bonustype",
        "BUDGET_CATEGORY": "budgetcategory",
        "BUDGET_EXCHANGE_RATE": "budgetexchangerate",
        "BUDGET_IMPORT": "budgetimport",
        "BULK_OWNERSHIP_TRANSFER": "bulkownershiptransfer",
        "BUNDLE_INSTALLATION_SCRIPT": "bundleinstallationscript",
        "CALENDAR_EVENT": "calendarevent",
        "CAMPAIGN": "campaign",
        "CAMPAIGN_AUDIENCE": "campaignaudience",
        "CAMPAIGN_CATEGORY": "campaigncategory",
        "CAMPAIGN_CHANNEL": "campaignchannel",
        "CAMPAIGN_FAMILY": "campaignfamily",
        "CAMPAIGN_OFFER": "campaignoffer",
        "CAMPAIGN_RESPONSE": "campaignresponse",
        "CAMPAIGN_SEARCH_ENGINE": "campaignsearchengine",
        "CAMPAIGN_SUBSCRIPTION": "campaignsubscription",
        "CAMPAIGN_TEMPLATE": "campaigntemplate",
        "CAMPAIGN_VERTICAL": "campaignvertical",
        "CARDHOLDER_AUTHENTICATION": "cardholderauthentication",
        "CASH_REFUND": "cashrefund",
        "CASH_SALE": "cashsale",
        "CHARGE": "charge",
        "CHARGE_PERIOD_SEGMENT": "chargeperiodsegment",
        "CHARGE_RULE": "chargerule",
        "CHECK": "check",
        "CLASSIFICATION": "classification",
        "CLIENT_SCRIPT": "clientscript",
        "CLOSE_TEMPLATE_TASK": "closetemplatetask",
        "CMS_CONTENT": "cmscontent",
        "CMS_CONTENT_TYPE": "cmscontenttype",
        "CMS_PAGE": "cmspage",
        "COMMERCE_CATEGORY": "commercecategory",
        "COMPETITOR": "competitor",
        "CONSOLIDATED_EXCHANGE_RATE": "consolidatedexchangerate",
        "CONSTRUCTION_CHANGE_ORDER": "constructionchangeorder",
        "CONSTRUCTION_CONTRACT": "constructioncontract",
        "CONSTRUCTION_ESTIMATE": "constructionestimate",
        "CONSTRUCTION_UOM": "constructionuom",
        "CONSTRUCT_PAYMENT_APPLICATION": "constructpaymentapplication",
        "CONTACT": "contact",
        "CONTACT_CATEGORY": "contactcategory",
        "CONTACT_ROLE": "contactrole",
        "COST_CATEGORY": "costcategory",
        "COUPON_CODE": "couponcode",
        "CREDIT_CARD_CHARGE": "creditcardcharge",
        "CREDIT_CARD_REFUND": "creditcardrefund",
        "CREDIT_MEMO": "creditmemo",
        "CURRENCY": "currency",
        "CURRENCY_RATE": "currencyrate",
        "CUSTOMER": "customer",
        "CUSTOMER_CATEGORY": "customercategory",
        "CUSTOMER_DEPOSIT": "customerdeposit",
        "CUSTOMER_HEALTH_OVERVIEW": "customerhealthoverview",
        "CUSTOMER_HEALTH_SCORE": "customerhealthscore",
        "CUSTOMER_MESSAGE": "customermessage",
        "CUSTOMER_PAYMENT": "customerpayment",
        "CUSTOMER_PAYMENT_AUTHORIZATION": "customerpaymentauthorization",
        "CUSTOMER_REFUND": "customerrefund",
        "CUSTOMER_STATUS": "customerstatus",
        "CUSTOMER_SUBSIDIARY_RELATIONSHIP": "customersubsidiaryrelationship",
        "CUSTOM_PURCHASE": "custompurchase",
        "CUSTOM_RECORD": "customrecord",
        "CUSTOM_SALE": "customsale",
        "CUSTOM_TRANSACTION": "customtransaction",
        "DEPARTMENT": "department",
        "DEPOSIT": "deposit",
        "DEPOSIT_APPLICATION": "depositapplication",
        "DESCRIPTION_ITEM": "descriptionitem",
        "DIGITAL_WALLET_CONFIGURATION": "digitalwalletconfiguration",
        "DISCOUNT_ITEM": "discountitem",
        "DOWNLOAD_ITEM": "downloaditem",
        "EMAIL_TEMPLATE": "emailtemplate",
        "EMPLOYEE": "employee",
        "EMPLOYEE_CHANGE_REQUEST": "employeechangerequest",
        "EMPLOYEE_CHANGE_REQUEST_TYPE": "employeechangerequesttype",
        "EMPLOYEE_EXPENSE_SOURCE_TYPE": "employeeexpensesourcetype",
        "EMPLOYEE_STATUS": "employeestatus",
        "EMPLOYEE_TYPE": "employeetype",
        "ENTITY_ACCOUNT_MAPPING": "entityaccountmapping",
        "ENTITY_GROUP": "entitygroup",
        "ESTIMATE": "estimate",
        "EXEMPTION_CERTIFICATE": "exemptioncertificate",
        "EXPENSE": "expense",
        "EXPENSE_AMORTIZATION_EVENT": "expenseamortizationevent",
        "EXPENSE_CATEGORY": "expensecategory",
        "EXPENSE_PLAN": "expenseplan",
        "EXPENSE_REPORT": "expensereport",
        "EXPENSE_REPORT_POLICY": "expensereportpolicy",
        "FAIR_VALUE_FORMULA": "fairvalueformula",
        "FAIR_VALUE_PRICE": "fairvalueprice",
        "FINANCIAL_INSTITUTION": "financialinstitution",
        "FIXED_AMOUNT_PROJECT_REVENUE_RULE": "fixedamountprojectrevenuerule",
        "FOLDER": "folder",
        "FORMAT_PROFILE": "formatprofile",
        "FULFILLMENT_REQUEST": "fulfillmentrequest",
        "GENERAL_TOKEN": "generaltoken",
        "GENERIC_RESOURCE": "genericresource",
        "GIFT_CERTIFICATE": "giftcertificate",
        "GIFT_CERTIFICATE_ITEM": "giftcertificateitem",
        "GLOBAL_ACCOUNT_MAPPING": "globalaccountmapping",
        "GLOBAL_INVENTORY_RELATIONSHIP": "globalinventoryrelationship",
        "GL_NUMBERING_SEQUENCE": "glnumberingsequence",
        "GOAL": "goal",
        "HCM_JOB": "hcmjob",
        "IMPACT_SUBCATEGORY": "impactsubcategory",
        "IMPORTED_EMPLOYEE_EXPENSE": "importedemployeeexpense",
        "INBOUND_SHIPMENT": "inboundshipment",
        "INTERCOMP_ALLOCATION_SCHEDULE": "intercompallocationschedule",
        "INTER_COMPANY_JOURNAL_ENTRY": "intercompanyjournalentry",
        "INTER_COMPANY_TRANSFER_ORDER": "intercompanytransferorder",
        "INVENTORY_ADJUSTMENT": "inventoryadjustment",
        "INVENTORY_COST_REVALUATION": "inventorycostrevaluation",
        "INVENTORY_COUNT": "inventorycount",
        "INVENTORY_DETAIL": "inventorydetail",
        "INVENTORY_ITEM": "inventoryitem",
        "INVENTORY_NUMBER": "inventorynumber",
        "INVENTORY_STATUS": "inventorystatus",
        "INVENTORY_STATUS_CHANGE": "inventorystatuschange",
        "INVENTORY_TRANSFER": "inventorytransfer",
        "INVENTORY_WORKSHEET": "inventoryworksheet",
        "INVOICE": "invoice",
        "INVOICE_GROUP": "invoicegroup",
        "ISSUE": "issue",
        "ISSUE_PRODUCT": "issueproduct",
        "ISSUE_PRODUCT_VERSION": "issueproductversion",
        "ITEM_ACCOUNT_MAPPING": "itemaccountmapping",
        "ITEM_COLLECTION": "itemcollection",
        "ITEM_COLLECTION_ITEM_MAP": "itemcollectionitemmap",
        "ITEM_DEMAND_PLAN": "itemdemandplan",
        "ITEM_FULFILLMENT": "itemfulfillment",
        "ITEM_GROUP": "itemgroup",
        "ITEM_LOCATION_CONFIGURATION": "itemlocationconfiguration",
        "ITEM_PROCESS_FAMILY": "itemprocessfamily",
        "ITEM_PROCESS_GROUP": "itemprocessgroup",
        "ITEM_RECEIPT": "itemreceipt",
        "ITEM_REVISION": "itemrevision",
        "ITEM_SUPPLY_PLAN": "itemsupplyplan",
        "JOB": "job",
        "JOB_STATUS": "jobstatus",
        "JOB_TYPE": "jobtype",
        "JOURNAL_ENTRY": "journalentry",
        "KIT_ITEM": "kititem",
        "LABOR_BASED_PROJECT_REVENUE_RULE": "laborbasedprojectrevenuerule",
        "LEAD": "lead",
        "LEAD_SOURCE": "leadsource",
        "LOCATION": "location",
        "LOT_NUMBERED_ASSEMBLY_ITEM": "lotnumberedassemblyitem",
        "LOT_NUMBERED_INVENTORY_ITEM": "lotnumberedinventoryitem",
        "MANUFACTURING_COST_TEMPLATE": "manufacturingcosttemplate",
        "MANUFACTURING_OPERATION_TASK": "manufacturingoperationtask",
        "MANUFACTURING_ROUTING": "manufacturingrouting",
        "MAP_REDUCE_SCRIPT": "mapreducescript",
        "MARKUP_ITEM": "markupitem",
        "MASSUPDATE_SCRIPT": "massupdatescript",
        "MEM_DOC": "memdoc",
        "MERCHANDISE_HIERARCHY_LEVEL": "merchandisehierarchylevel",
        "MERCHANDISE_HIERARCHY_NODE": "merchandisehierarchynode",
        "MERCHANDISE_HIERARCHY_VERSION": "merchandisehierarchyversion",
        "MESSAGE": "message",
        "MFG_PLANNED_TIME": "mfgplannedtime",
        "NEXUS": "nexus",
        "NON_INVENTORY_ITEM": "noninventoryitem",
        "NOTE": "note",
        "NOTE_TYPE": "notetype",
        "OPPORTUNITY": "opportunity",
        "ORDER_RESERVATION": "orderreservation",
        "ORDER_SCHEDULE": "orderschedule",
        "ORDER_TYPE": "ordertype",
        "OTHER_CHARGE_ITEM": "otherchargeitem",
        "OTHER_NAME": "othername",
        "OTHER_NAME_CATEGORY": "othernamecategory",
        "PARTNER": "partner",
        "PARTNER_CATEGORY": "partnercategory",
        "PAYCHECK": "paycheck",
        "PAYCHECK_INSIGHT_STATEMENT": "paycheckinsightstatement",
        "PAYCHECK_JOURNAL": "paycheckjournal",
        "PAYMENT_ADJUSTMENT": "paymentadjustment",
        "PAYMENT_CARD": "paymentcard",
        "PAYMENT_CARD_TOKEN": "paymentcardtoken",
        "PAYMENT_ITEM": "paymentitem",
        "PAYMENT_METHOD": "paymentmethod",
        "PAYMENT_RUN": "paymentrun",
        "PAYMENT_TOKEN_TYPE": "paymenttokentype",
        "PAYROLL_ITEM": "payrollitem",
        "PCT_COMPLETE_PROJECT_REVENUE_RULE": "pctcompleteprojectrevenuerule",
        "PERFORMANCE_METRIC": "performancemetric",
        "PERFORMANCE_REVIEW": "performancereview",
        "PERFORMANCE_REVIEW_SCHEDULE": "performancereviewschedule",
        "PERIOD_END_JOURNAL": "periodendjournal",
        "PHONE_CALL": "phonecall",
        "PICK_DECOMPOSITION": "pickdecomposition",
        "PICK_STRATEGY": "pickstrategy",
        "PICK_TASK": "picktask",
        "PLANNED_ORDER": "plannedorder",
        "PLANNING_ITEM_CATEGORY": "planningitemcategory",
        "PLANNING_ITEM_GROUP": "planningitemgroup",
        "PLANNING_RULE_GROUP": "planningrulegroup",
        "PLANNING_VIEW": "planningview",
        "PORTLET": "portlet",
        "PRICE_BOOK": "pricebook",
        "PRICE_LEVEL": "pricelevel",
        "PRICE_PLAN": "priceplan",
        "PRICING_GROUP": "pricinggroup",
        "PROJECT_EXPENSE_TYPE": "projectexpensetype",
        "PROJECT_IC_CHARGE_REQUEST": "projecticchargerequest",
        "PROJECT_TASK": "projecttask",
        "PROJECT_TEMPLATE": "projecttemplate",
        "PROMOTION_CODE": "promotioncode",
        "PROSPECT": "prospect",
        "PURCHASE_CONTRACT": "purchasecontract",
        "PURCHASE_ORDER": "purchaseorder",
        "PURCHASE_REQUISITION": "purchaserequisition",
        "REALLOCATE_ITEM": "reallocateitem",
        "RECEIVE_INBOUND_SHIPMENT": "receiveinboundshipment",
        "RESOURCE_ALLOCATION": "resourceallocation",
        "RESOURCE_GROUP": "resourcegroup",
        "RESTLET": "restlet",
        "RETURN_AUTHORIZATION": "returnauthorization",
        "REVENUE_ARRANGEMENT": "revenuearrangement",
        "REVENUE_COMMITMENT": "revenuecommitment",
        "REVENUE_COMMITMENT_REVERSAL": "revenuecommitmentreversal",
        "REVENUE_PLAN": "revenueplan",
        "REV_REC_FIELD_MAPPING": "revrecfieldmapping",
        "REV_REC_SCHEDULE": "revrecschedule",
        "REV_REC_TEMPLATE": "revrectemplate",
        "SAAS_METRIC": "saasmetric",
        "SALES_CAMPAIGN": "salescampaign",
        "SALES_CHANNEL": "saleschannel",
        "SALES_ORDER": "salesorder",
        "SALES_PRICE_RULE": "salespricerule",
        "SALES_PRICE_RULE_ENTRY": "salespriceruleentry",
        "SALES_ROLE": "salesrole",
        "SALES_TAX_ITEM": "salestaxitem",
        "SCHEDULED_SCRIPT": "scheduledscript",
        "SCHEDULED_SCRIPT_INSTANCE": "scheduledscriptinstance",
        "SCRIPT_DEPLOYMENT": "scriptdeployment",
        "SERIALIZED_ASSEMBLY_ITEM": "serializedassemblyitem",
        "SERIALIZED_INVENTORY_ITEM": "serializedinventoryitem",
        "SERVICE_ITEM": "serviceitem",
        "SHIP_ITEM": "shipitem",
        "SITE_CATEGORY": "sitecategory",
        "SOLUTION": "solution",
        "STATISTICAL_JOURNAL_ENTRY": "statisticaljournalentry",
        "STORE_PICKUP_FULFILLMENT": "storepickupfulfillment",
        "SUBSCRIPTION": "subscription",
        "SUBSCRIPTION_CHANGE_ORDER": "subscriptionchangeorder",
        "SUBSCRIPTION_LINE": "subscriptionline",
        "SUBSCRIPTION_PLAN": "subscriptionplan",
        "SUBSCRIPTION_TERM": "subscriptionterm",
        "SUBSIDIARY": "subsidiary",
        "SUBSIDIARY_SETTINGS": "subsidiarysettings",
        "SUBTOTAL_ITEM": "subtotalitem",
        "SUITELET": "suitelet",
        "SUPPLY_CHAIN_SNAPSHOT": "supplychainsnapshot",
        "SUPPLY_CHAIN_SNAPSHOT_SIMULATION": "supplychainsnapshotsimulation",
        "SUPPLY_CHANGE_ORDER": "supplychangeorder",
        "SUPPLY_PLAN_DEFINITION": "supplyplandefinition",
        "SUPPORT_CASE": "supportcase",
        "SUPPORT_CASE_ORIGIN": "supportcaseorigin",
        "SUPPORT_CASE_PRIORITY": "supportcasepriority",
        "SUPPORT_CASE_STATUS": "supportcasestatus",
        "SUPPORT_CASE_TYPE": "supportcasetype",
        "TASK": "task",
        "TAX_ACCT": "taxacct",
        "TAX_ADJUSTMENT_JOURNAL_ENTRY": "taxadjustmentjournalentry",
        "TAX_GROUP": "taxgroup",
        "TAX_LIABILITY_PAYMENT": "taxliabilitypayment",
        "TAX_PERIOD": "taxperiod",
        "TAX_SCHEDULE": "taxschedule",
        "TAX_TYPE": "taxtype",
        "TERM": "term",
        "TIME_BILL": "timebill",
        "TIME_ENTRY": "timeentry",
        "TIME_OFF_CHANGE": "timeoffchange",
        "TIME_OFF_PLAN": "timeoffplan",
        "TIME_OFF_REQUEST": "timeoffrequest",
        "TIME_OFF_RULE": "timeoffrule",
        "TIME_OFF_TYPE": "timeofftype",
        "TIME_SHEET": "timesheet",
        "TOPIC": "topic",
        "TRANSACTION_MATCH": "transactionmatch",
        "TRANSCRIPT": "transcript",
        "TRANSFER_ORDER": "transferorder",
        "UNITS_TYPE": "unitstype",
        "UNLOCKED_TIME_PERIOD": "unlockedtimeperiod",
        "USAGE": "usage",
        "USEREVENT_SCRIPT": "usereventscript",
        "VENDOR": "vendor",
        "VENDOR_AUTOMATED_CLEARING_HOUSE": "vendorautomatedclearinghouse",
        "VENDOR_BILL": "vendorbill",
        "VENDOR_CATEGORY": "vendorcategory",
        "VENDOR_CREDIT": "vendorcredit",
        "VENDOR_PAYMENT": "vendorpayment",
        "VENDOR_PREPAYMENT": "vendorprepayment",
        "VENDOR_PREPAYMENT_APPLICATION": "vendorprepaymentapplication",
        "VENDOR_RETURN_AUTHORIZATION": "vendorreturnauthorization",
        "VENDOR_SUBSIDIARY_RELATIONSHIP": "vendorsubsidiaryrelationship",
        "WAVE": "wave",
        "WBS": "wbs",
        "WEBSITE": "website",
        "WIN_LOSS_REASON": "winlossreason",
        "WORKFLOW_ACTION_SCRIPT": "workflowactionscript",
        "WORKPLACE": "workplace",
        "WORK_ORDER": "workorder",
        "WORK_ORDER_CLOSE": "workorderclose",
        "WORK_ORDER_COMPLETION": "workordercompletion",
        "WORK_ORDER_ISSUE": "workorderissue",
        "ZONE": "zone"
    },
    "record.Type member count": 339,
    "record.Type.SCRIPT": "undefined",
    "typeof record.Type.SCRIPT": "undefined"
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 5000,
        "before": 5000
    }
}
```

## Explanation

`record.Type.SCRIPT` is undefined at run time, so `noInvalidEnumMember` reported a real mistake: a call such as `record.load({ type: record.Type.SCRIPT, ... })` passes `undefined` as the type. The script record types are `CLIENT_SCRIPT`, `SCHEDULED_SCRIPT`, `MAP_REDUCE_SCRIPT` and the like, as the type definitions list.

`record.Type` has 339 members at run time; the type definitions list 330. Every member the type definitions list exists at run time with the same value. These nine exist at run time but are missing from the type definitions:

| Member                          | Value                         |
| ------------------------------- | ----------------------------- |
| `ALLCLOSE_TEMPLATE`             | `allclosetemplate`            |
| `CLOSE_TEMPLATE_TASK`           | `closetemplatetask`           |
| `CONSTRUCTION_CHANGE_ORDER`     | `constructionchangeorder`     |
| `CONSTRUCTION_CONTRACT`         | `constructioncontract`        |
| `CONSTRUCTION_ESTIMATE`         | `constructionestimate`        |
| `CONSTRUCTION_UOM`              | `constructionuom`             |
| `CONSTRUCT_PAYMENT_APPLICATION` | `constructpaymentapplication` |
| `EXEMPTION_CERTIFICATE`         | `exemptioncertificate`        |
| `TRANSCRIPT`                    | `transcript`                  |

No member of the type definitions is missing at run time. The list is the account's at 2026.2; a member that depends on a feature may be absent from an account without it, which this run cannot show.

## Decision

- `noInvalidEnumMember` keeps reporting `record.Type.SCRIPT` (a true positive).
- The nine members above are added as an enum-member gap in `scripts/typings-gaps.ts`, cited to this page, so `noInvalidEnumMember` no longer reports them; the typings test fails once the type definitions list them, and the gap is then removed.
- An issue for the type definitions repository lists the nine members: [headintheclouddev/typings-suitescript-2.1#493](https://github.com/headintheclouddev/typings-suitescript-2.1/issues/493).
