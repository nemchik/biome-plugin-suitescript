// Where @hitc/netsuite-types is behind or wrong. Most entries are things Oracle
// documents that the typings do not list yet (a typings gap). The generated data adds
// them so the rules do not report valid code. Each entry cites Oracle's page; remove
// it once the typings have the option or member (the typings test fails when one is no
// longer needed). The option list is empty while the typings cover every option Oracle
// documents. An enum-member gap may instead cite a verification, for a member that
// exists at runtime but that neither Oracle's page nor the typings list. A
// requirement gap is not a missing thing: it is an option the typings require and NetSuite
// does not, and it always cites a verification.

/** Options of one function: those the typings lack (an option gap) or wrongly require. */
export interface Gap {
  module: string;
  fn: string;
  options: string[];
  source: string;
}

const HELP = "https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/";

export const GAPS: Gap[] = [];

/** Options the typings require that a call works without (a requirement gap). */
export const REQUIREMENT_GAPS: Gap[] = [
  {
    fn: "format",
    // C-056 (docs/verification/contradictions.md): Oracle's page requires it too.
    module: "N/url",
    options: ["params"],
    source: "docs/verification/results/require-options-missing.md",
  },
];

/** A module member that the typings lack (a member gap). */
export interface ExportGap {
  module: string;
  name: string;
  source: string;
}

/** Member gaps for the named members of one module, all cited to its module page. */
function members(module: string, page: string, names: string[]): ExportGap[] {
  return names.map((name) => ({ module, name, source: `${HELP}${page}` }));
}

// Each module page's member table, read in full (#110). The C- ids are in
// docs/verification/contradictions.md. Every member here exists at runtime on
// NetSuite 2026.2 (docs/verification/results/module-member-gaps.md).
export const EXPORT_GAPS: ExportGap[] = [
  {
    // C-009 (docs/verification/contradictions.md)
    module: "N/util",
    name: "isAsyncFunction",
    source: `${HELP}section_159485198809.html`,
  },
  // C-031: methods the type definitions do not declare.
  ...members("N/action", "section_1510761537.html", ["getBulkStatus"]),
  ...members("N/certificateControl", "section_1547247950.html", [
    "lock",
    "unlock",
  ]),
  ...members("N/keyControl", "section_1557413213.html", ["lock", "unlock"]),
  // C-032: enums the type definitions declare without exporting, or do not declare.
  ...members("N/https", "section_4418229131.html", ["HashAlg"]),
  ...members("N/llm", "article_9123730083.html", [
    "ChatRole",
    "EmbedModelFamily",
    "ModelFamily",
    "ReRankModelFamily",
    "ReasoningEffort",
    "SafetyMode",
    "ToolParameterType",
    "Truncate",
  ]),
  ...members("N/machineTranslation", "article_3151132758.html", ["Language"]),
  ...members("N/query", "section_1510275060.html", [
    "PeriodAdjustment",
    "PeriodCode",
    "PeriodType",
  ]),
  ...members("N/sftp", "section_4617004932.html", [
    "DEFAULT_PORT_NUMBER",
    "MAX_CONNECT_TIMEOUT",
    "MAX_PORT_NUMBER",
    "MIN_CONNECT_TIMEOUT",
    "MIN_PORT_NUMBER",
  ]),
  ...members("N/task", "section_4345787858.html", ["ActionCondition"]),
  ...members("N/task/accounting/recognition", "section_1554472720.html", [
    "TaskStatus",
    "TaskType",
  ]),
  ...members("N/workbook", "article_159006350818.html", [
    "Aggregation",
    "AspectType",
    "ChartType",
    "ConstantType",
    "DateTimeHierarchy",
    "DateTimeProperty",
    "ExpressionType",
    "FontStyle",
    "FontWeight",
    "Image",
    "Position",
    "Stacking",
    "TemporalUnit",
    "TextAlign",
    "TextDecorationLine",
    "TextDecorationStyle",
    "TotalLine",
    "Unit",
  ]),
];

/** Members of a module enum that the typings lack (an enum-member gap). */
export interface EnumGap {
  module: string;
  enum: string;
  members: string[];
  source: string;
}

// Read at runtime on NetSuite 2026.2. test/typings.test.ts compares the gaps that cite
// this page with the names it recorded.
const ENUM_ENTRIES = "docs/verification/results/module-enum-entries.md";

export const ENUM_GAPS: EnumGap[] = [
  {
    enum: "HashAlg",
    members: ["MD5", "SHA1"],
    // C-008 (docs/verification/contradictions.md): MD5 and SHA1 exist at
    // runtime, but createHash rejects them, so the typings omit them on purpose.
    // noWeakHash reports their use; noInvalidEnumMember must not.
    module: "N/crypto",
    source: "docs/verification/results/crypto-hashalg.md",
  },
  {
    enum: "FieldType",
    members: ["DATETIME"],
    // C-004 (docs/verification/contradictions.md): DATETIME exists at runtime,
    // but addField and List.addColumn reject it, as Oracle's FieldType page says.
    // noUnsupportedServerWidgetFieldType reports its use; noInvalidEnumMember
    // must not.
    module: "N/ui/serverWidget",
    source: "docs/verification/results/serverwidget-options.md",
  },
  {
    enum: "Type",
    members: [
      "ALLCLOSE_TEMPLATE",
      "CLOSE_TEMPLATE_TASK",
      "CONSTRUCTION_CHANGE_ORDER",
      "CONSTRUCTION_CONTRACT",
      "CONSTRUCTION_ESTIMATE",
      "CONSTRUCTION_UOM",
      "CONSTRUCT_PAYMENT_APPLICATION",
      "EXEMPTION_CERTIFICATE",
      "TRANSCRIPT",
    ],
    // record.Type lists these at runtime on NetSuite 2026.2 (339 members); the
    // type definitions (2026.2.11, 330 members) omit them. record.Type.SCRIPT
    // is undefined at runtime and stays reported. Reported upstream:
    // https://github.com/headintheclouddev/typings-suitescript-2.1/issues/493
    module: "N/record",
    source: "docs/verification/results/record-type-members.md",
  },
  {
    enum: "Type",
    members: [
      "ARRAY_1_CANNOT_BE_EMPTY",
      "ATTEMPT_TO_CHANGE_READ_ONLY_OR_DISABLED_FIELD_1",
      "CANNOT_RESUBMIT_SUBMITTED_ASYNC_DOCUMENT_CAPTURE_TASK",
      "CAN_RERANK_1_DOCUMENTS_AT_MAXIMUM",
      "COHERE_VISION_DOES_NOT_SUPPORT_TOOLING",
      "DUPLICATE_PARAMETER_NAME",
      "DUPLICATE_TOOL_NAME",
      "DUPLICATE_TOOL_RESULT",
      "FEATURES_CANNOT_BE_EMPTY",
      "FEATURE_1_DOES_NOT_SUPPORT_LANGUAGE_2",
      "FILE_CANNOT_BE_EMPTY",
      "FREQUENCY_PENALTY_PARAMETER_NOT_AVAILABLE",
      "INCOMPATIBLE_DOCUMENT_TYPE_FOR_FEATURE_1",
      "INVALID_DIMENSIONS",
      "INVALID_DOCUMENT_CAPTURE_RESULT",
      "INVALID_DOCUMENT_TYPE",
      "INVALID_EXPRESSION_1_EXPECTED_PARAMETER_TYPE_2_GOT_3",
      "INVALID_EXPRESSION_NOT_COMPARABLE",
      "INVALID_FIELD_VALUE_WITH_REASON",
      "INVALID_REASONING_EFFORT",
      "INVALID_SAFETY_MODE",
      "INVALID_TOOL_PARAMETER_TYPE",
      "INVALID_VERBOSITY",
      "INVALID_WEB_SEARCH_CONTEXT",
      "MACRO_REFERENCE_IS_NO_LONGER_VALID",
      "MAX_TOKENS_PER_DOCUMENT_CANNOT_EXCEED_1",
      "MAX_TOKENS_PER_DOCUMENT_MUST_BE_POSITIVE",
      "MODEL_1_DOES_NOT_ACCEPT_RESPONSE_FORMAT",
      "MODEL_1_DOES_NOT_ACCEPT_SAFETY_MODE",
      "NEW_TYPES_NOT_DEFINED",
      "NO_DOCUMENTS_TO_RERANK",
      "NO_VALID_TOOL_AVAILABLE",
      "PRESENCE_PENALTY_PARAMETER_NOT_AVAILABLE",
      "REASONING_EFFORT_PARAMETER_NOT_AVAILABLE",
      "SSS_INVALID_REDIRECT_OPERATION_ID",
      "SSS_INVALID_VALUE_WITH_REASON",
      "SSS_REASON_EXPECTED_TYPE",
      "TEMPERATURE_PARAMETER_NOT_AVAILABLE",
      "TOP_K_PARAMETER_NOT_AVAILABLE",
      "TOP_N_CANNOT_EXCEED_NUMBER_OF_DOCUMENTS",
      "TOP_N_MUST_BE_POSITIVE",
      "TOP_P_PARAMETER_NOT_AVAILABLE",
      "UNSUPPORTED_FILE_TYPE",
      "UNSUPPORTED_FILE_TYPE_1_USE_2",
      "UNSUPPORTED_OUTPUT_FORMAT",
      "UNSUPPORTED_SAFETY_MODE",
      "VERBOSITY_PARAMETER_NOT_AVAILABLE",
      "WEB_SEARCH_CONTEXT_PARAMETER_NOT_AVAILABLE",
      "WRITE_OPERATION_NOT_PERMITTED_ON_READ_ONLY_INSTANCE",
    ],
    module: "N/error",
    source: ENUM_ENTRIES,
  },
  {
    enum: "Country",
    members: [
      "COTE_DIVOIRE",
      "DEMOCRATIC_REPUBLIC_OF_CONGO",
      "NETHERLANDS_ANTILLES",
      "SERBIA_AND_MONTENEGRO",
      "defaultCountry",
    ],
    // defaultCountry was "US" in the run; the other four are also on Oracle's page.
    module: "N/format/i18n",
    source: ENUM_ENTRIES,
  },
  {
    enum: "SortLocale",
    members: ["FI_FI", "ID_ID", "NO_NO", "VI_VN"],
    // On Oracle's query.SortLocale page too.
    module: "N/query",
    source: ENUM_ENTRIES,
  },
  {
    enum: "Type",
    members: [
      "AGENT_CONVERSATION",
      "AGENT_MESSAGE",
      "COMMISSION_AUTHORIZATION_LINK",
      "COMPANY_PREFERENCE",
      "FLUX",
      "RECENT_ACTIVITY",
      "RECENT_ACTIVITY_STATUS",
      "RECENT_ACTIVITY_TYPE",
      "SUITE_AGENT",
    ],
    // Which members query.Type has depends on the role, so three runs under different
    // permissions supply its gaps (this one and the next two). Each name exists at runtime but
    // is undocumented: Oracle's query.Type page (section_1510878994) lists none of
    // them. That page says the account and its enabled features matter too, so the
    // gaps can still lack a real member.
    module: "N/query",
    source: ENUM_ENTRIES,
  },
  {
    enum: "Type",
    members: [
      "ADV_INTERCOMPANY_JOURNAL_ENTRY",
      "CASH_SALE",
      "CREDIT_MEMO",
      "CUSTOMER_PAYMENT",
      "ESTIMATE",
      "INVOICE",
      "ITEM_FULFILLMENT",
      "ITEM_RECEIPT",
      "JOURNAL_ENTRY",
      "JOURNAL_TRANSACTIONS",
      "MANUFACTURING_TRANSACTION_ART_BASE",
      "OPPORTUNITIES_AND_ESTIMATES",
      "ORDERS_AND_RETURNS",
      "PURCHASE_ORDER",
      "RECEIVABLES",
      "RECENT_TRANSACTIONS",
      "RECENT_TRANSACTIONS_WITHOUT_JOURNAL",
      "RETURN_AUTHORIZATION",
      "SALES_ORDER",
      "SALES_OVERVIEW",
      "TOP_SELLING_ITEMS",
      "TRANSACTION_INVENTORY_NUMBER",
      "VENDOR_BILL",
    ],
    // Read with 13 transaction permissions.
    module: "N/query",
    source: "docs/verification/results/query-type-members.md",
  },
  {
    enum: "Type",
    members: [
      "ACCOUNT_PERIOD_ACTIVITY",
      "ASSEMBLY_BUILD",
      "ASSEMBLY_ITEM",
      "ASSEMBLY_UNBUILD",
      "BIN_TRANSFER",
      "BIN_WORKSHEET",
      "BLANKET_PURCHASE_ORDER",
      "CASH_REFUND",
      "CHECK",
      "COMPANY_CONTACT_RELATIONSHIP",
      "CREDIT_CARD_CHARGE",
      "CREDIT_CARD_REFUND",
      "CUSTOMER_CHARGE",
      "CUSTOMER_DEPOSIT",
      "CUSTOMER_REFUND",
      "DEPOSIT",
      "DEPOSIT_APPLICATION",
      "DESCRIPTION_ITEM",
      "DISCOUNT_ITEM",
      "EXPENSE",
      "EXPENSE_REPORT",
      "INBOUND_SHIPMENT_LINK",
      "INTERCOMPANY_TRANSFER_ORDER",
      "INVENTORY_ADJUSTMENT",
      "INVENTORY_BALANCE",
      "INVENTORY_COST_ACCOUNTING",
      "INVENTORY_COUNT",
      "INVENTORY_DISTRIBUTION",
      "INVENTORY_ITEM",
      "INVENTORY_STATUS_CHANGE",
      "INVENTORY_TRANSFER",
      "INVENTORY_WORKSHEET",
      "ITEM_GROUP",
      "KIT_ITEM",
      "LOT_NUMBERED_ASSEMBLY_ITEM",
      "LOT_NUMBERED_INVENTORY_ITEM",
      "MARKUP_ITEM",
      "NON_INVENTORY_PURCHASE_ITEM",
      "NON_INVENTORY_RESALE_ITEM",
      "NON_INVENTORY_SALE_ITEM",
      "OPPORTUNITY",
      "OTHER_CHARGE_PURCHASE_ITEM",
      "OTHER_CHARGE_RESALE_ITEM",
      "OTHER_CHARGE_SALE_ITEM",
      "OWNERSHIP_TRANSFER",
      "PARTNER_FOR_AUDIENCE_FIELD_VALUES",
      "PAYMENT_ITEM",
      "PAYMENT_RUN",
      "PURCHASE_CONTRACT",
      "REALIZED_GAIN_OR_LOSS",
      "ROUNDING_GAIN_OR_LOSS",
      "SERIALIZED_ASSEMBLY_ITEM",
      "SERIALIZED_INVENTORY_ITEM",
      "SERVICE_PURCHASE_ITEM",
      "SERVICE_RESALE_ITEM",
      "SERVICE_SALE_ITEM",
      "STATISTICAL_ACCOUNT",
      "SUBTOTAL_ITEM",
      "TAX_ACCT",
      "TRANSFER",
      "TRANSFER_ORDER",
      "UN_REALIZED_GAIN_OR_LOSS",
      "VENDOR_CREDIT",
      "VENDOR_PAYMENT",
      "VENDOR_PREPAYMENT",
      "VENDOR_PREPAYMENT_APPLICATION",
      "VENDOR_RETURN_AUTHORIZATION",
      "WORK_ORDER",
    ],
    // Read with 43 transaction, entity and item permissions. The page has ten of the
    // names above too.
    module: "N/query",
    source: "docs/verification/results/query-type-members-more.md",
  },
  {
    enum: "ContextType",
    members: [
      "AGENTICCOMMERCE",
      "CUSTOMTOOL",
      "EVENTSUBSCRIBER",
      "SUBSCRIBERSCRIPT",
    ],
    module: "N/runtime",
    source: ENUM_ENTRIES,
  },
];
