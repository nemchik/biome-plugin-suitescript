// Which record types are transactions, for the rules whose advice differs on one.

/**
 * The transaction record types, by their `record.Type` value. The list is made by hand, not
 * generated. Compared on 2026-12-23 with Oracle's records reference
 * (`netsuite-suitescript-records-reference`, `recordCategory`) and its "SuiteScript
 * Supported Records" page (chapter_N3170023). Each type is in the category "Transaction" in
 * both, except:
 * - `custompurchase` and `customsale`: in the reference only.
 * - `expensereport`, `purchasecontract` and `purchaserequisition`: on the page only.
 * - `taxliabilitypayment`: in the reference with the category "Unknown", not on the page.
 * - `customtransaction`, `inventoryworksheet` and `taxadjustmentjournalentry`: in neither.
 *
 * That the last four are transactions is unverified: they are in `record.Type` in the type
 * definitions, and their names say so. Both sources also put records in that category that
 * this list leaves out, as their names say they are no transaction, such as `charge`,
 * `saleschannel` and `timesheet`. A type missing here counts as another record, so a rule may
 * give advice that does not fit it: add it.
 */
export const TRANSACTION_TYPES: ReadonlySet<string> = new Set([
  "advintercompanyjournalentry",
  "assemblybuild",
  "assemblyunbuild",
  "bintransfer",
  "binworksheet",
  "blanketpurchaseorder",
  "cashrefund",
  "cashsale",
  "check",
  "creditcardcharge",
  "creditcardrefund",
  "creditmemo",
  "customerdeposit",
  "customerpayment",
  "customerrefund",
  "custompurchase",
  "customsale",
  "customtransaction",
  "deposit",
  "depositapplication",
  "estimate",
  "expensereport",
  "fulfillmentrequest",
  "intercompanyjournalentry",
  "intercompanytransferorder",
  "inventoryadjustment",
  "inventorycostrevaluation",
  "inventorycount",
  "inventorystatuschange",
  "inventorytransfer",
  "inventoryworksheet",
  "invoice",
  "itemfulfillment",
  "itemreceipt",
  "journalentry",
  "opportunity",
  "orderreservation",
  "paycheck",
  "paycheckjournal",
  "periodendjournal",
  "purchasecontract",
  "purchaseorder",
  "purchaserequisition",
  "returnauthorization",
  "revenuearrangement",
  "revenuecommitment",
  "revenuecommitmentreversal",
  "salesorder",
  "statisticaljournalentry",
  "storepickupfulfillment",
  "taxadjustmentjournalentry",
  "taxliabilitypayment",
  "transferorder",
  "vendorbill",
  "vendorcredit",
  "vendorpayment",
  "vendorprepayment",
  "vendorprepaymentapplication",
  "vendorreturnauthorization",
  "wave",
  "workorder",
  "workorderclose",
  "workordercompletion",
  "workorderissue",
]);

/**
 * A custom transaction type of the account's own: `customsale_quote`, `customsale101`. Both
 * forms are unverified: no source in this repository shows such an id.
 */
const CUSTOM = /^custom(?:purchase|sale|transaction)/;

/** Whether a record type, by its `record.Type` value, is a transaction. */
export const isTransactionType = (type: string): boolean =>
  TRANSACTION_TYPES.has(type) || CUSTOM.test(type);
