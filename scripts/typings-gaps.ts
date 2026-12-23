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
];
