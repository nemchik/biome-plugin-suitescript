// Which record types are transactions, for the rules whose advice differs on one.

/**
 * The transaction record types, by their `record.Type` value: those of Oracle's records
 * reference (`netsuite-suitescript-records-reference`, category "Transaction", less those
 * that are none, such as `saleschannel` and `timesheet`), and the ones it does not have,
 * such as `expensereport`.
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
  "invoice",
  "itemfulfillment",
  "itemreceipt",
  "journalentry",
  "opportunity",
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
  "transferorder",
  "vendorbill",
  "vendorcredit",
  "vendorpayment",
  "vendorprepayment",
  "vendorprepaymentapplication",
  "vendorreturnauthorization",
  "workorder",
  "workorderclose",
  "workordercompletion",
  "workorderissue",
]);

/** A custom transaction type of the account's own, such as `customsale_quote`. */
const CUSTOM = /^custom(?:purchase|sale|transaction)_/;

/** Whether a record type, by its `record.Type` value, is a transaction. */
export const isTransactionType = (type: string): boolean =>
  TRANSACTION_TYPES.has(type) || CUSTOM.test(type);
