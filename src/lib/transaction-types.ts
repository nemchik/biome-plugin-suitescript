// Which record types are transactions, for the rules whose advice differs on one.

/**
 * The transaction record types, by their `record.Type` value. The list is made by hand, not
 * generated: Oracle's records reference (`netsuite-suitescript-records-reference`) and its
 * "SuiteScript Supported Records" page (chapter_N3170023) put many records in the category
 * "Transaction" that are not one, such as `charge`, `saleschannel` and `timesheet`, and miss
 * some of `record.Type` that are, such as `inventoryworksheet`. Compared with both and with
 * `record.Type` in the type definitions on 2026-12-23. A type missing here counts as another
 * record, so a rule may give advice that does not fit it: add it.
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

/** A custom transaction type of the account's own: `customsale_quote`, `customsale101`. */
const CUSTOM = /^custom(?:purchase|sale|transaction)/;

/** Whether a record type, by its `record.Type` value, is a transaction. */
export const isTransactionType = (type: string): boolean =>
  TRANSACTION_TYPES.has(type) || CUSTOM.test(type);
