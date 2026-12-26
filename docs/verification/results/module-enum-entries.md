# Names and values of enums in `N/error`, `N/format/i18n`, `N/query`, `N/record`, `N/recordContext`, `N/runtime` and `N/workbook`

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-25
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/module-enum-entries.js](../../../verification/probes/module-enum-entries.js)
- **Contradictions settled:** C-032 (extends [module-member-gaps](module-member-gaps.md) with the values)
- **Issue:** none

## Test

```js
/**
 * Which names and values do the enums hold that Oracle's unit testing stubs
 * lack or leave empty? module-member-gaps counted the keys of some and read no
 * value.
 *
 * Each module is loaded with its own `require` call inside `run()`, never as a
 * `define` dependency, so one that fails to load cannot stop the host from
 * loading. For each enum, `sameAsName` lists the names whose value is the name
 * itself and `values` holds the others. A nested object is read two levels
 * down. The two `Currency` enums depend on the account's currencies, so they
 * give only a count and the shape of the entries, and a name or value holding
 * a custom object's script id is counted, not printed.
 *
 * `N/action` and `N/sftp` are in module-enum-entries-writing, because the package
 * counts them as writing modules. `N/crypto/certificate`'s `HashAlg` is left
 * out: crypto-hmac-algorithms has its values.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @contradiction C-032
 */
define([], () => ({
    run() {
        const result = {};
        const CUSTOM = /cust(?:om[a-z]*|body|col|entity|item|list|record)_/i;
        const plain = (value, depth) => {
            if (value === undefined) return "undefined";
            if (typeof value === "function") return "a function";
            if (value === null || typeof value !== "object") return value;
            if (depth === 0) return "an object";
            const out = {};
            for (const key of Object.keys(value)) {
                try {
                    out[key] = plain(value[key], depth - 1);
                } catch (e) {
                    out[key] = `THROWS: ${e.name}: ${e.message}`;
                }
            }
            return out;
        };
        const describe = (value, shapeOnly) => {
            const type = typeof value;
            if (value === undefined || value === null) return String(value);
            if (type !== "object" && type !== "function")
                return { type, value };
            const names = Object.keys(value);
            const out = { count: names.length, type };
            if (shapeOnly) {
                out.namesAreThreeCapitals = names.every((n) =>
                    /^[A-Z]{3}$/.test(n),
                );
                out.valuesAreTheNames = names.every((n) => value[n] === n);
                return out;
            }
            out.sameAsName = [];
            out.values = {};
            let custom = 0;
            for (const name of names) {
                let entry;
                try {
                    entry = plain(value[name], 2);
                } catch (e) {
                    entry = `THROWS: ${e.name}: ${e.message}`;
                }
                if (CUSTOM.test(name) || CUSTOM.test(JSON.stringify(entry))) {
                    custom += 1;
                } else if (entry === name) out.sameAsName.push(name);
                else out.values[name] = entry;
            }
            if (custom > 0) out.customNotPrinted = custom;
            return out;
        };
        /** Runs one require and describes the enums, or says why it could not. */
        const check = (label, names, load) => {
            const out = { loaded: "neither, before require returned" };
            result[label] = out;
            try {
                load(
                    (module) => {
                        out.loaded = "success";
                        for (const name of names) {
                            try {
                                out[name] = describe(
                                    module[name],
                                    name === "Currency",
                                );
                            } catch (e) {
                                out[name] = `THROWS: ${e.name}: ${e.message}`;
                            }
                        }
                    },
                    (e) => {
                        out.loaded = `error: ${e?.name}: ${e?.message}`;
                    },
                );
            } catch (e) {
                out.loaded = `THROWS: ${e.name}: ${e.message}`;
            }
        };

        check("N/error", ["Type"], (ok, fail) =>
            require(["N/error"], ok, fail),
        );
        check(
            "N/format/i18n",
            [
                "Country",
                "Currency",
                "PhoneFieldMaxLength",
                "PhoneNumberFormatType",
                "SubsidiaryCountry",
            ],
            (ok, fail) => require(["N/format/i18n"], ok, fail),
        );
        check(
            "N/query",
            [
                "MetadataProvider",
                "Operator",
                "RelativeDateRange",
                "SortLocale",
                "Type",
            ],
            (ok, fail) => require(["N/query"], ok, fail),
        );
        check("N/record", ["Event"], (ok, fail) =>
            require(["N/record"], ok, fail),
        );
        check("N/recordContext", ["ContextType"], (ok, fail) =>
            require(["N/recordContext"], ok, fail),
        );
        check("N/runtime", ["ContextType"], (ok, fail) =>
            require(["N/runtime"], ok, fail),
        );
        check(
            "N/workbook",
            [
                "ChildNodesSelector",
                "ComparisonType",
                "ConstantType",
                "Currency",
                "DateTimeHierarchy",
                "DateTimeProperty",
                "DescendantOrSelfNodesSelector",
                "ExpressionType",
                "TemporalUnit",
            ],
            (ok, fail) => require(["N/workbook"], ok, fail),
        );
        return result;
    },
}));
```

## Results

```json
{
    "N/error": {
        "Type": {
            "count": 275,
            "customNotPrinted": 1,
            "sameAsName": [
                "ARRAY_1_CANNOT_BE_EMPTY",
                "AT_LEAST_ONE_EXPRESSION_IS_NEEDED",
                "ATTEMPT_TO_CHANGE_READ_ONLY_OR_DISABLED_FIELD_1",
                "A_SCRIPT_IS_ATTEMPTING_TO_EDIT_THE_1_SUBLIST_THIS_SUBLIST_IS_CURRENTLY_IN_READONLY_MODE_AND_CANNOT_BE_EDITED_CALL_YOUR_NETSUITE_ADMINISTRATOR_TO_DISABLE_THIS_SCRIPT_IF_YOU_NEED_TO_SUBMIT_THIS_RECORD",
                "BUTTONS_MUST_INCLUDE_BOTH_A_LABEL_AND_VALUE",
                "CANNOT_CREATE_RECORD_DRAFT_OF_EXISTING_RECORD",
                "CANNOT_CREATE_RECORD_INSTANCE",
                "CANNOT_DETERMINE_TYPE_FOR_ALIAS",
                "CANNOT_DETERMINE_VALUE_FOR_ALIAS",
                "CANNOT_RESUBMIT_SUBMITTED_ASYNC_DOCUMENT_CAPTURE_TASK",
                "CANNOT_RESUBMIT_SUBMITTED_ASYNC_PIVOT_TASK",
                "CANNOT_RESUBMIT_SUBMITTED_ASYNC_QUERY_TASK",
                "CANNOT_RESUBMIT_SUBMITTED_ASYNC_SEARCH_TASK",
                "CANNOT_RESUBMIT_SUBMITTED_ASYNC_SUITEQL_TASK",
                "CAN_EMBED_1_INPUTS_AT_MAXIMUM",
                "CAN_REFERENCE_ONLY_PERSISTED_DATASET",
                "CAN_RERANK_1_DOCUMENTS_AT_MAXIMUM",
                "CAN_SELECT_ONLY_ONE_DEFAULT_CHOICE",
                "COHERE_VISION_DOES_NOT_SUPPORT_TOOLING",
                "COLOR_VALUE_MUST_BE_6_HEXADECIMAL_DIGITS_OF_THE_FORM_RRGGBB__EXAMPLE_FF0000_FOR_RED",
                "CREDIT_CARD_NUMBERS_MUST_CONTAIN_BETWEEN_13_AND_20_DIGITS",
                "CREDIT_CARD_NUMBER_IS_NOT_VALID__PLEASE_CHECK_THAT_ALL_DIGITS_WERE_ENTERED_CORRECTLY",
                "CREDIT_CARD_NUMBER_MUST_CONTAIN_ONLY_DIGITS",
                "DATASET_NAME_IS_MISSING",
                "DEFAULT_CHOICE_IS_MISSING",
                "DOCUMENT_CANNOT_BE_EMPTY",
                "DOCUMENT_IDS_MUST_BE_UNIQUE",
                "DOCUMENT_TOO_LARGE",
                "DUPLICATE_PARAMETER_NAME",
                "DUPLICATE_TOOL_NAME",
                "DUPLICATE_TOOL_RESULT",
                "EACH_VIEW_MUST_HAVE_AN_ID",
                "EACH_VIEW_MUST_HAVE_A_NAME",
                "EMPTY_KEY_NOT_ALLOWED_FOR_1",
                "EXPRESSION_CANNOT_BE_SPECIFIED_WHEN_USING_COUNT_DISTINCT_AGGREGATION",
                "EXPRESSION_MUST_BE_SPECIFIED_WHEN_USING_OTHER_THAN_COUNT_DISTINCT_AGGREGATION",
                "EXPRESSIONS_CANNOT_BE_SPECIFIED_WHEN_USING_OTHER_THAN_COUNT_DISTINCT_AGGREGATION",
                "EXPRESSIONS_MUST_BE_SPECIFIED_WHEN_USING_COUNT_DISTINCT_AGGREGATION",
                "FAILED_AN_UNEXPECTED_ERROR_OCCURRED",
                "FEATURE_1_DOES_NOT_SUPPORT_LANGUAGE_2",
                "FEATURES_CANNOT_BE_EMPTY",
                "FIELD_1_ALREADY_CONTAINS_A_SUBRECORD_YOU_CANNOT_CALL_CREATESUBRECORD",
                "FIELD_1_CANNOT_BE_EMPTY",
                "FIELD_1_IS_NOT_A_SUBRECORD_FIELD",
                "FIELD_MUST_CONTAIN_A_VALUE",
                "FILE_CANNOT_BE_EMPTY",
                "FORM_VALIDATION_FAILED_YOU_CANNOT_CREATE_THIS_SUBRECORD",
                "FORM_VALIDATION_FAILED_YOU_CANNOT_SUBMIT_THIS_RECORD",
                "FREQUENCY_PENALTY_PARAMETER_NOT_AVAILABLE",
                "HISTORY_IS_ONLY_AVAILABLE_FOR_THE_LAST_30_DAYS",
                "IDENTIFIERS_CAN_CONTAIN_ONLY_DIGITS_ALPHABETIC_CHARACTERS_OR__WITH_NO_SPACES",
                "ID_CANNOT_HAVE_MORE_THAN_N_CHARACTERS",
                "INCOMPATIBLE_DOCUMENT_TYPE_FOR_FEATURE_1",
                "INPUT_TOO_LARGE",
                "INVALID_AGGREGATE_TYPE",
                "INVALID_AGGREGATION",
                "INVALID_ALGORITHM",
                "INVALID_ALPHA_VALUE",
                "INVALID_ASPECT_TYPE",
                "INVALID_CERTIFICATE_TYPE",
                "INVALID_CHART_TYPE",
                "INVALID_CHAT_ROLE",
                "INVALID_COLOR_VALUE",
                "INVALID_COLUMN_ALIAS",
                "INVALID_COLUMN_FOR_SORTING",
                "INVALID_CONFIGURATION_UNABLE_TO_CHANGE_REQUIRE_CONFIGURATION_FOR_1",
                "INVALID_CONFIGURATION_UNABLE_TO_CHANGE_REQUIRE_CONFIGURATION_WITHOUT_A_CONTEXT",
                "INVALID_CONFLICT_RESOLUTION_1",
                "INVALID_CURRENCY",
                "INVALID_DATASET_ID",
                "INVALID_DATE_ID",
                "INVALID_DATE_OBJECT",
                "INVALID_DATE_VALUE_MUST_BE_1",
                "INVALID_DATE_VALUE_MUST_BE_ON_OR_AFTER_1CUTOFF_DATE",
                "INVALID_DIMENSIONS",
                "INVALID_DIRECTION_FOR_SORTING",
                "INVALID_DOCUMENT_TYPE",
                "INVALID_DOCUMENT_CAPTURE_RESULT",
                "INVALID_EMAILS_FOUND",
                "INVALID_EMBED_MODEL_FAMILY_VALUE",
                "INVALID_EXPRESSION",
                "INVALID_EXPRESSION_1_EXPECTED_PARAMETER_TYPE_2_GOT_3",
                "INVALID_EXPRESSION_NOT_COMPARABLE",
                "INVALID_FIELD_CONTEXT",
                "INVALID_FIELD_ID",
                "INVALID_FIELD_INDEX",
                "INVALID_FIELD_VALUE",
                "INVALID_FIELD_VALUE_WITH_REASON",
                "INVALID_FILTER_FIELD_FOR_CURRENT_VIEW",
                "INVALID_FLD_VALUE",
                "INVALID_FONT_SIZE",
                "INVALID_FONT_STYLE",
                "INVALID_FONT_WEIGHT",
                "INVALID_FORMULA_TYPE",
                "INVALID_FREQUENCY_PENALTY_VALUE",
                "INVALID_HTTP_METHOD",
                "INVALID_ID_PREFIX",
                "INVALID_IMAGE",
                "INVALID_KEY_TYPE",
                "INVALID_LANGUAGE",
                "INVALID_LOCALE",
                "INVALID_MAX_TOKENS_VALUE",
                "INVALID_MODEL_FAMILY_VALUE",
                "INVALID_NUMBER_MUST_BE_BETWEEN_1_AND_2",
                "INVALID_NUMBER_MUST_BE_GREATER_THAN_1",
                "INVALID_NUMBER_MUST_BE_LOWER_THAN_1",
                "INVALID_NUMBER_OR_PERCENTAGE",
                "INVALID_OPERATION",
                "INVALID_OPERATOR",
                "INVALID_OR_UNSUPPORTED_RECORD_TYPE_1",
                "INVALID_OWNER_CATEGORY",
                "INVALID_PAGE_INDEX",
                "INVALID_PAGE_RANGE",
                "INVALID_PERIOD_ADJUSTMENT",
                "INVALID_PERIOD_CODE",
                "INVALID_PERIOD_TYPE",
                "INVALID_POSITION",
                "INVALID_PRESENCE_PENALTY_VALUE",
                "INVALID_REASONING_EFFORT",
                "INVALID_RETURN_TYPE_EXPECTED_1",
                "INVALID_SAFETY_MODE",
                "INVALID_SEARCH_OPERATOR",
                "INVALID_SEARCH_TYPE",
                "INVALID_SIGNATURE",
                "INVALID_SIGNATURE_TAG",
                "INVALID_SORT",
                "INVALID_SORT_LOCALE",
                "INVALID_STACKING_TYPE",
                "INVALID_SUBRECORD_MERGE",
                "INVALID_SUITEAPP_APPLICATION_ID",
                "INVALID_TASK_TYPE",
                "INVALID_TEMPERATURE_VALUE",
                "INVALID_TEMPORAL_UNIT",
                "INVALID_TEXT_ALIGN",
                "INVALID_TEXT_DECORATION_LINE",
                "INVALID_TEXT_DECORATION_STYLE",
                "INVALID_TOOL_PARAMETER_TYPE",
                "INVALID_TOP_K_VALUE",
                "INVALID_TOP_P_VALUE",
                "INVALID_TOTAL_LINE",
                "INVALID_TRUNCATION_METHOD",
                "INVALID_TYPE_1_USE_2",
                "INVALID_VERBOSITY",
                "INVALID_UNIT",
                "INVALID_URL_SPACES_ARE_NOT_ALLOWED_IN_THE_URL",
                "INVALID_URL_URL_MUST_START_WITH_HTTP_HTTPS_FTP_OR_FILE",
                "INVALID_WEB_SEARCH_CONTEXT",
                "INVALID_WORKBOOK_ID",
                "MACRO_REFERENCE_IS_NO_LONGER_VALID",
                "MAX_TOKENS_PER_DOCUMENT_MUST_BE_POSITIVE",
                "MAX_TOKENS_PER_DOCUMENT_CANNOT_EXCEED_1",
                "MISSING_MANDATORY_FIELDS",
                "MODEL_1_DOES_NOT_ACCEPT_DOCUMENTS",
                "MODEL_1_DOES_NOT_ACCEPT_IMAGE",
                "MODEL_1_DOES_NOT_ACCEPT_PREAMBLE",
                "MODEL_1_DOES_NOT_ACCEPT_RESPONSE_FORMAT",
                "MODEL_1_DOES_NOT_ACCEPT_SAFETY_MODE",
                "MUTUALLY_EXCLUSIVE_ARGUMENTS",
                "NAME_CANNOT_BE_EMPTY",
                "NAME_CANNOT_HAVE_MORE_THAN_N_CHARACTERS",
                "NEITHER_ARGUMENT_DEFINED",
                "NEW_TYPES_NOT_DEFINED",
                "NON_KATAKANA_DATA_FOUND",
                "NOTICE_THE_CREDIT_CARD_APPEARS_TO_BE_INCORRECT",
                "NOT_SUPPORTED_ON_CURRENT_SUBRECORD",
                "NO_ASPECTS_DEFINED",
                "NO_CHILDREN_DEFINED",
                "NO_COLUMN_DEFINED",
                "NO_DATASET_DEFINED",
                "NO_DIMENSION_ITEM_DEFINED",
                "NO_DOCUMENTS_TO_RERANK",
                "NO_ELEMENTS_DEFINED",
                "NO_INPUTS_TO_EMBED",
                "NO_MEASURES_DEFINED",
                "NO_RULE_DEFINED",
                "NO_SELECTORS_DEFINED",
                "NO_SORT_BY_DEFINED",
                "NO_VALID_TOOL_AVAILABLE",
                "NOTHING_TO_TRANSLATE",
                "ONLY_API_SECRET_IS_ACCEPTED",
                "OPERATION_IS_NOT_ALLOWED",
                "OPERATOR_ARITY_MISMATCH",
                "PASSWORD_CANNOT_HAVE_MORE_THAN_N_CHARACTERS",
                "PHONE_NUMBER_SHOULD_HAVE_SEVEN_DIGITS_OR_MORE",
                "PLEASE_ENTER_AN_EXPIRATION_DATE_IN_MMYYYY_FORMAT",
                "PLEASE_ENTER_A_VALID_FROM_START_DATE_IN_MMYYYY_FORMAT",
                "PLEASE_INCLUDE_THE_AREA_CODE_FOR_PHONE_NUMBER",
                "PRESENCE_PENALTY_PARAMETER_NOT_AVAILABLE",
                "PROPERTY_VALUE_CONFLICT",
                "READ_ONLY_PROPERTY",
                "REASONING_EFFORT_PARAMETER_NOT_AVAILABLE",
                "RELATIONSHIP_ALREADY_USED",
                "SCRIPT_EXECUTION_USAGE_LIMIT_EXCEEDED",
                "SELECT_OPTION_ALREADY_PRESENT",
                "SELECT_OPTION_NOT_FOUND",
                "SERVER_SIDE_VALIDATION_FAILED",
                "SIGNATURE_VERIFICATION_FAILED",
                "SSS_ARGUMENT_DISCREPANCY",
                "SSS_DUPLICATE_ALIAS",
                "SSS_INVALID_ACTION_ID",
                "SSS_INVALID_API_USAGE",
                "SSS_INVALID_COUNTRY_ID",
                "SSS_INVALID_CURRENCY_ID",
                "SSS_INVALID_FORMAT_TYPE",
                "SSS_INVALID_GETSELECTOPTION_FILTER_OPERATOR",
                "SSS_INVALID_MACRO_ID",
                "SSS_INVALID_READ_SIZE",
                "SSS_INVALID_REDIRECT_OPERATION_ID",
                "SSS_INVALID_SEARCH_RESULT_INDEX",
                "SSS_INVALID_SEGMENT_SEPARATOR",
                "SSS_INVALID_SRCH_OPERATOR",
                "SSS_INVALID_SUBLIST",
                "SSS_INVALID_SUBLIST_OPERATION",
                "SSS_INVALID_TYPE_ARG",
                "SSS_INVALID_UI_OBJECT_TYPE",
                "SSS_INVALID_URL",
                "SSS_INVALID_VALUE_WITH_REASON",
                "SSS_METHOD_IS_ONLY_ALLOWED_FOR_MATRIX_FIELD",
                "SSS_METHOD_IS_ONLY_ALLOWED_FOR_MULTISELECT_FIELD",
                "SSS_METHOD_IS_ONLY_ALLOWED_FOR_SELECT_FIELD",
                "SSS_MISSING_ALIAS",
                "SSS_MISSING_REQD_ARGUMENT",
                "SSS_NOT_YET_SUPPORTED",
                "SSS_REASON_EXPECTED_TYPE",
                "SSS_RECORD_DOES_NOT_SATISFY_CONDITION",
                "SSS_RECORD_TYPE_MISMATCH",
                "SSS_SEARCH_FOR_EACH_LIMIT_EXCEEDED",
                "SSS_SEARCH_RESULT_LIMIT_EXCEEDED",
                "SSS_SUBLIST_DOESNT_SUPPORT_MOVING_LINES",
                "SSS_TAG_CANNOT_BE_EMPTY",
                "SSS_UNSUPPORTED_METHOD",
                "TABLE_DOES_NOT_EXIST",
                "TEMPERATURE_PARAMETER_NOT_AVAILABLE",
                "TOP_K_PARAMETER_NOT_AVAILABLE",
                "TOP_N_CANNOT_EXCEED_NUMBER_OF_DOCUMENTS",
                "TOP_N_MUST_BE_POSITIVE",
                "TOP_P_PARAMETER_NOT_AVAILABLE",
                "UNSUPPORTED_FILE_TYPE",
                "UNSUPPORTED_SAFETY_MODE",
                "PIVOT_DOES_NOT_EXIST",
                "THAT_RECORD_IS_NOT_EDITABLE",
                "THE_FIELD_1_CONTAINED_MORE_THAN_THE_MAXIMUM_NUMBER__2__OF_CHARACTERS_ALLOWED",
                "THE_OPTIONS_ARE_MUTUALLY_EXCLUSIVE_1_2_ARG2_",
                "TOO_MANY_RESULTS",
                "TOP_K_VALUE_INVALID",
                "TRANSLATION_HANDLE_IS_IN_AN_ILLEGAL_STATE",
                "UNHANDLED_ERRORS_ON_RESTORE",
                "UNKNOWN_CONTEXT_TYPE",
                "UNKNOWN_PARAM",
                "UNRECOGNIZED_MODEL_PARAMETERS",
                "UNRECOGNIZED_OCI_CONFIG_PARAMETERS",
                "UNSUPPORTED_COLOR",
                "UNSUPPORTED_FILE_TYPE_1_USE_2",
                "UNSUPPORTED_NUMBER_OF_TOKENS",
                "UNSUPPORTED_OUTPUT_FORMAT",
                "VALUE_1_OUTSIDE_OF_VALID_MINMAX_RANGE_FOR_FIELD_2",
                "VERBOSITY_PARAMETER_NOT_AVAILABLE",
                "WEB_SEARCH_CONTEXT_PARAMETER_NOT_AVAILABLE",
                "WORKBOOK_NAME_IS_MISSING",
                "WRITE_OPERATION_NOT_PERMITTED_ON_READ_ONLY_INSTANCE",
                "WRONG_PARAMETER_TYPE",
                "WS_INVALID_REFERENCE_KEY_1",
                "WS_NO_PERMISSIONS_TO_SET_VALUE",
                "YOU_HAVE_ATTEMPTED_AN_UNSUPPORTED_ACTION",
                "INVALID_RCRD_TYPE",
                "SSS_TAX_REGISTRATION_REQUIRED"
            ],
            "type": "object",
            "values": {
                "EMPTY_KEY_NOT_ALLOWED": "EMPTY_KEY_NOT_ALLOWED_FOR_1",
                "INVALID_GETSELECTOPTION_FILTER_OPERATOR": "SSS_INVALID_GETSELECTOPTION_FILTER_OPERATOR",
                "INVALID_KEY_OR_REF": "WS_INVALID_REFERENCE_KEY_1",
                "INVALID_SCRIPT_OPERATION_ON_READONLY_SUBLIST_FIELD": "A_SCRIPT_IS_ATTEMPTING_TO_EDIT_THE_1_SUBLIST_THIS_SUBLIST_IS_CURRENTLY_IN_READONLY_MODE_AND_CANNOT_BE_EDITED_CALL_YOUR_NETSUITE_ADMINISTRATOR_TO_DISABLE_THIS_SCRIPT_IF_YOU_NEED_TO_SUBMIT_THIS_RECORD",
                "INVALID_SUBLIST_OPERATION": "SSS_INVALID_SUBLIST_OPERATION",
                "INVALID_UI_OBJECT_TYPE": "SSS_INVALID_UI_OBJECT_TYPE",
                "METHOD_IS_ONLY_ALLOWED_FOR_MATRIX_FIELD": "SSS_METHOD_IS_ONLY_ALLOWED_FOR_MATRIX_FIELD",
                "MISSING_REQD_ARGUMENT": "SSS_MISSING_REQD_ARGUMENT"
            }
        },
        "loaded": "success"
    },
    "N/format/i18n": {
        "Country": {
            "count": 255,
            "sameAsName": [
                "ANDORRA",
                "UNITED_ARAB_EMIRATES",
                "AFGHANISTAN",
                "ANTIGUA_AND_BARBUDA",
                "ANGUILLA",
                "ALBANIA",
                "ARMENIA",
                "NETHERLANDS_ANTILLES",
                "ANGOLA",
                "ANTARCTICA",
                "ARGENTINA",
                "AMERICAN_SAMOA",
                "AUSTRIA",
                "AUSTRALIA",
                "ARUBA",
                "ALAND_ISLANDS",
                "AZERBAIJAN",
                "BOSNIA_AND_HERZEGOVINA",
                "BARBADOS",
                "BANGLADESH",
                "BELGIUM",
                "BURKINAFASO",
                "BULGARIA",
                "BAHRAIN",
                "BURUNDI",
                "BENIN",
                "SAINT_BARTHELEMY",
                "BERMUDA",
                "BRUNEI_DARUSSALAM",
                "BOLIVIA",
                "BONAIRE",
                "BRAZIL",
                "BAHAMAS",
                "BHUTAN",
                "BOUVET_ISLAND",
                "BOTSWANA",
                "BELARUS",
                "BELIZE",
                "CANADA",
                "COCOS_ISLANDS",
                "DEMOCRATIC_REPUBLIC_OF_CONGO",
                "CENTRAL_AFRICAN_REPUBLIC",
                "REPUBLIC_OF_CONGO",
                "SWITZERLAND",
                "COTE_DIVOIRE",
                "COOK_ISLANDS",
                "CHILE",
                "CAMEROON",
                "CHINA",
                "COLOMBIA",
                "COSTARICA",
                "SERBIA_AND_MONTENEGRO",
                "CUBA",
                "CAPEVERDE",
                "CURACAO",
                "CHRISTMAS_ISLAND",
                "CYPRUS",
                "CZECH_REPUBLIC",
                "GERMANY",
                "DJIBOUTI",
                "DENMARK",
                "DOMINICA",
                "DOMINICAN_REPUBLIC",
                "ALGERIA",
                "CEUTA_AND_MELILLA",
                "ECUADOR",
                "ESTONIA",
                "EGYPT",
                "WESTERN_SAHARA",
                "ERITREA",
                "SPAIN",
                "ETHIOPIA",
                "FINLAND",
                "FIJI",
                "FALKLAND_ISLANDS",
                "MICRONESIA",
                "FAROE_ISLANDS",
                "FRANCE",
                "GABON",
                "UNITED_KINGDOM",
                "GRENADA",
                "GEORGIA",
                "FRENCHGUIANA",
                "GUERNSEY",
                "GHANA",
                "GIBRALTAR",
                "GREENLAND",
                "GAMBIA",
                "GUINEA",
                "GUADELOUPE",
                "EQUATORIAL_GUINEA",
                "GREECE",
                "SOUTH_GEORGIA",
                "GUATEMALA",
                "GUAM",
                "GUINEA_BISSAU",
                "GUYANA",
                "HONGKONG",
                "HEARD_AND_MCDONALD_ISLANDS",
                "HONDURAS",
                "CROATIA",
                "HAITI",
                "HUNGARY",
                "CANARY_ISLANDS",
                "INDONESIA",
                "IRELAND",
                "ISRAEL",
                "ISLEOFMAN",
                "INDIA",
                "BRITISH_INDIAN_OCEAN_TERRITORY",
                "IRAQ",
                "IRAN",
                "ICELAND",
                "ITALY",
                "JERSEY",
                "JAMAICA",
                "JORDAN",
                "JAPAN",
                "KENYA",
                "KYRGYZSTAN",
                "CAMBODIA",
                "KIRIBATI",
                "COMOROS",
                "SAINT_KITTS_AND_NEVIS",
                "KOREA_NORTH",
                "KOREA_SOUTH",
                "KUWAIT",
                "CAYMAN_ISLANDS",
                "KAZAKHSTAN",
                "LAOS",
                "LEBANON",
                "SAINTLUCIA",
                "LIECHTENSTEIN",
                "SRILANKA",
                "LIBERIA",
                "LESOTHO",
                "LITHUANIA",
                "LUXEMBOURG",
                "LATVIA",
                "LIBYA",
                "MOROCCO",
                "MONACO",
                "MOLDOVA",
                "MONTENEGRO",
                "SAINTMARTIN",
                "MADAGASCAR",
                "MARSHALL_ISLANDS",
                "MACEDONIA",
                "MALI",
                "MYANMAR",
                "MONGOLIA",
                "MACAU",
                "NORTHERN_MARIANA_ISLANDS",
                "MARTINIQUE",
                "MAURITANIA",
                "MONTSERRAT",
                "MALTA",
                "MAURITIUS",
                "MALDIVES",
                "MALAWI",
                "MEXICO",
                "MALAYSIA",
                "MOZAMBIQUE",
                "NAMIBIA",
                "NEWCALEDONIA",
                "NIGER",
                "NORFOLKISLAND",
                "NIGERIA",
                "NICARAGUA",
                "NETHERLANDS",
                "NORWAY",
                "NEPAL",
                "NAURU",
                "NIUE",
                "NEWZEALAND",
                "OMAN",
                "PANAMA",
                "PERU",
                "FRENCH_POLYNESIA",
                "PAPUA_NEW_GUINEA",
                "PHILIPPINES",
                "PAKISTAN",
                "POLAND",
                "ST_PIERREANDMIQUELON",
                "PITCAIRN_ISLAND",
                "PUERTORICO",
                "STATE_OF_PALESTINE",
                "PORTUGAL",
                "PALAU",
                "PARAGUAY",
                "QATAR",
                "REUNION_ISLAND",
                "ROMANIA",
                "SERBIA",
                "RUSSIAN_FEDERATION",
                "RWANDA",
                "SAUDI_ARABIA",
                "SOLOMON_ISLANDS",
                "SEYCHELLES",
                "SUDAN",
                "SWEDEN",
                "SINGAPORE",
                "SAINT_HELENA",
                "SLOVENIA",
                "SVALBARD_AND_JANMAYEN_ISLANDS",
                "SLOVAK_REPUBLIC",
                "SIERRALEONE",
                "SANMARINO",
                "SENEGAL",
                "SOMALIA",
                "SURINAME",
                "SOUTHSUDAN",
                "SAOTOME_AND_PRINCIPE",
                "ELSALVADOR",
                "SINT_MAARTEN",
                "SYRIAN_ARAB_REPUBLIC",
                "SWAZILAND",
                "TURKSAND_CAICOS_ISLANDS",
                "CHAD",
                "FRENCH_SOUTHERN_TERRITORIES",
                "TOGO",
                "THAILAND",
                "TAJIKISTAN",
                "TOKELAU",
                "EASTTIMOR",
                "TURKMENISTAN",
                "TUNISIA",
                "TONGA",
                "TURKEY",
                "TRINIDADANDTOBAGO",
                "TUVALU",
                "TAIWAN",
                "TANZANIA",
                "UKRAINE",
                "UGANDA",
                "US_MINOR_OUTLYING_ISLANDS",
                "UNITEDSTATES",
                "URUGUAY",
                "UZBEKISTAN",
                "VATICAN",
                "SAINT_VINCENT_AND_THE_GRENADINES",
                "VENEZUELA",
                "VIRGINISLANDS_UK",
                "VIRGINISLANDS_USA",
                "VIETNAM",
                "VANUATU",
                "WALLIS_AND_FUTUNA",
                "SAMOA",
                "KOSOVO",
                "YEMEN",
                "MAYOTTE",
                "SOUTHAFRICA",
                "ZAMBIA",
                "ZIMBABWE"
            ],
            "type": "object",
            "values": {
                "defaultCountry": "US"
            }
        },
        "Currency": {
            "count": 4,
            "namesAreThreeCapitals": true,
            "type": "object",
            "valuesAreTheNames": true
        },
        "PhoneFieldMaxLength": {
            "type": "string",
            "value": "32"
        },
        "PhoneNumberFormatType": {
            "count": 4,
            "sameAsName": ["E164", "INTERNATIONAL", "NATIONAL", "RFC3966"],
            "type": "object",
            "values": {}
        },
        "SubsidiaryCountry": {
            "type": "string",
            "value": "US"
        },
        "loaded": "success"
    },
    "N/query": {
        "MetadataProvider": {
            "count": 2,
            "sameAsName": ["STATIC", "SUITE_QL"],
            "type": "object",
            "values": {}
        },
        "Operator": {
            "count": 42,
            "sameAsName": [
                "AFTER",
                "AFTER_NOT",
                "ANY_OF",
                "ANY_OF_NOT",
                "BEFORE",
                "BEFORE_NOT",
                "BETWEEN",
                "BETWEEN_NOT",
                "CONTAIN",
                "CONTAIN_NOT",
                "EMPTY",
                "EMPTY_NOT",
                "ENDWITH",
                "ENDWITH_NOT",
                "EQUAL",
                "EQUAL_NOT",
                "GREATER",
                "GREATER_NOT",
                "GREATER_OR_EQUAL",
                "GREATER_OR_EQUAL_NOT",
                "IS",
                "IS_NOT",
                "LESS",
                "LESS_NOT",
                "LESS_OR_EQUAL",
                "LESS_OR_EQUAL_NOT",
                "ON",
                "ON_NOT",
                "ON_OR_AFTER",
                "ON_OR_AFTER_NOT",
                "ON_OR_BEFORE",
                "ON_OR_BEFORE_NOT",
                "START_WITH",
                "START_WITH_NOT",
                "WITHIN",
                "WITHIN_NOT"
            ],
            "type": "object",
            "values": {
                "EXCLUDE_ALL": "MN_EXCLUDE",
                "EXCLUDE_ANY": "MN_EXCLUDE_ALL",
                "EXCLUDE_EXACTLY": "MN_EXCLUDE_EXACTLY",
                "INCLUDE_ALL": "MN_INCLUDE_ALL",
                "INCLUDE_ANY": "MN_INCLUDE",
                "INCLUDE_EXACTLY": "MN_INCLUDE_EXACTLY"
            }
        },
        "RelativeDateRange": {
            "count": 133,
            "sameAsName": [],
            "type": "object",
            "values": {
                "FISCAL_HALF_BEFORE_LAST": {
                    "dateId": "FHBL",
                    "end": {
                        "dateId": "FHBL",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "FHBL",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "FHBL",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "FISCAL_HALF_BEFORE_LAST_TO_DATE": {
                    "dateId": "FHBLTD",
                    "end": {
                        "dateId": "FHBLTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "FHBLTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "FHBLTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "FISCAL_QUARTER_BEFORE_LAST": {
                    "dateId": "FQBL",
                    "end": {
                        "dateId": "FQBL",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "FQBL",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "FQBL",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "FISCAL_QUARTER_BEFORE_LAST_TO_DATE": {
                    "dateId": "FQBLTD",
                    "end": {
                        "dateId": "FQBLTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "FQBLTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "FQBLTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "FISCAL_YEAR_BEFORE_LAST": {
                    "dateId": "FYBL",
                    "end": {
                        "dateId": "FYBL",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "FYBL",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "FYBL",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "FISCAL_YEAR_BEFORE_LAST_TO_DATE": {
                    "dateId": "FYBLTD",
                    "end": {
                        "dateId": "FYBLTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "FYBLTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "FYBLTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "FIVE_DAYS_AGO": {
                    "dateId": "DAGO5",
                    "end": {
                        "dateId": "DAGO5",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "DAGO5",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "DAGO5",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "FIVE_DAYS_FROM_NOW": {
                    "dateId": "DFN5",
                    "end": {
                        "dateId": "DFN5",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "DFN5",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "DFN5",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "FOUR_DAYS_AGO": {
                    "dateId": "DAGO4",
                    "end": {
                        "dateId": "DAGO4",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "DAGO4",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "DAGO4",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "FOUR_DAYS_FROM_NOW": {
                    "dateId": "DFN4",
                    "end": {
                        "dateId": "DFN4",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "DFN4",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "DFN4",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "FOUR_WEEKS_STARTING_THIS_WEEK": {
                    "dateId": "TWN3W",
                    "end": {
                        "dateId": "TWN3W",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "TWN3W",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "TWN3W",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "LAST_BUSINESS_WEEK": {
                    "dateId": "LBW",
                    "end": {
                        "dateId": "LBW",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "LBW",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "LBW",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "LAST_FISCAL_HALF": {
                    "dateId": "LFH",
                    "end": {
                        "dateId": "LFH",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "LFH",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "LFH",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "LAST_FISCAL_HALF_ONE_FISCAL_YEAR_AGO": {
                    "dateId": "LFHLFY",
                    "end": {
                        "dateId": "LFHLFY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "LFHLFY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "LFHLFY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "LAST_FISCAL_HALF_TO_DATE": {
                    "dateId": "LFHTD",
                    "end": {
                        "dateId": "LFHTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "LFHTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "LFHTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "LAST_FISCAL_QUARTER": {
                    "dateId": "LFQ",
                    "end": {
                        "dateId": "LFQ",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "LFQ",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "LFQ",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "LAST_FISCAL_QUARTER_ONE_FISCAL_YEAR_AGO": {
                    "dateId": "LFQLFY",
                    "end": {
                        "dateId": "LFQLFY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "LFQLFY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "LFQLFY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "LAST_FISCAL_QUARTER_TO_DATE": {
                    "dateId": "LFQTD",
                    "end": {
                        "dateId": "LFQTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "LFQTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "LFQTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "LAST_FISCAL_QUARTER_TWO_FISCAL_YEARS_AGO": {
                    "dateId": "LFQFYBL",
                    "end": {
                        "dateId": "LFQFYBL",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "LFQFYBL",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "LFQFYBL",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "LAST_FISCAL_YEAR": {
                    "dateId": "LFY",
                    "end": {
                        "dateId": "LFY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "LFY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "LFY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "LAST_FISCAL_YEAR_TO_DATE": {
                    "dateId": "LFYTD",
                    "end": {
                        "dateId": "LFYTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "LFYTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "LFYTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "LAST_MONTH": {
                    "dateId": "LM",
                    "end": {
                        "dateId": "LM",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "LM",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "LM",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "LAST_MONTH_ONE_FISCAL_QUARTER_AGO": {
                    "dateId": "LMLFQ",
                    "end": {
                        "dateId": "LMLFQ",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "LMLFQ",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "LMLFQ",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "LAST_MONTH_ONE_FISCAL_YEAR_AGO": {
                    "dateId": "LMLFY",
                    "end": {
                        "dateId": "LMLFY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "LMLFY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "LMLFY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "LAST_MONTH_TO_DATE": {
                    "dateId": "LMTD",
                    "end": {
                        "dateId": "LMTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "LMTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "LMTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "LAST_MONTH_TWO_FISCAL_QUARTERS_AGO": {
                    "dateId": "LMFQBL",
                    "end": {
                        "dateId": "LMFQBL",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "LMFQBL",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "LMFQBL",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "LAST_MONTH_TWO_FISCAL_YEARS_AGO": {
                    "dateId": "LMFYBL",
                    "end": {
                        "dateId": "LMFYBL",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "LMFYBL",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "LMFYBL",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "LAST_ROLLING_HALF": {
                    "dateId": "LRH",
                    "end": {
                        "dateId": "LRH",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "LRH",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "LRH",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "LAST_ROLLING_QUARTER": {
                    "dateId": "LRQ",
                    "end": {
                        "dateId": "LRQ",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "LRQ",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "LRQ",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "LAST_ROLLING_YEAR": {
                    "dateId": "LRY",
                    "end": {
                        "dateId": "LRY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "LRY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "LRY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "LAST_WEEK": {
                    "dateId": "LW",
                    "end": {
                        "dateId": "LW",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "LW",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "LW",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "LAST_WEEK_TO_DATE": {
                    "dateId": "LWTD",
                    "end": {
                        "dateId": "LWTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "LWTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "LWTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "LAST_YEAR": {
                    "dateId": "LY",
                    "end": {
                        "dateId": "LY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "LY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "LY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "LAST_YEAR_TO_DATE": {
                    "dateId": "LYTD",
                    "end": {
                        "dateId": "LYTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "LYTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "LYTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "MONTH_AFTER_NEXT": {
                    "dateId": "MAN",
                    "end": {
                        "dateId": "MAN",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "MAN",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "MAN",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "MONTH_AFTER_NEXT_TO_DATE": {
                    "dateId": "MANTD",
                    "end": {
                        "dateId": "MANTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "MANTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "MANTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "MONTH_BEFORE_LAST": {
                    "dateId": "MBL",
                    "end": {
                        "dateId": "MBL",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "MBL",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "MBL",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "MONTH_BEFORE_LAST_TO_DATE": {
                    "dateId": "MBLTD",
                    "end": {
                        "dateId": "MBLTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "MBLTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "MBLTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "NEXT_BUSINESS_WEEK": {
                    "dateId": "NBW",
                    "end": {
                        "dateId": "NBW",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "NBW",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "NBW",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "NEXT_FISCAL_HALF": {
                    "dateId": "NFH",
                    "end": {
                        "dateId": "NFH",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "NFH",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "NFH",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "NEXT_FISCAL_QUARTER": {
                    "dateId": "NFQ",
                    "end": {
                        "dateId": "NFQ",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "NFQ",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "NFQ",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "NEXT_FISCAL_YEAR": {
                    "dateId": "NFY",
                    "end": {
                        "dateId": "NFY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "NFY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "NFY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "NEXT_FOUR_WEEKS": {
                    "dateId": "N4W",
                    "end": {
                        "dateId": "N4W",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "N4W",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "N4W",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "NEXT_MONTH": {
                    "dateId": "NM",
                    "end": {
                        "dateId": "NM",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "NM",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "NM",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "NEXT_ONE_HALF": {
                    "dateId": "NOH",
                    "end": {
                        "dateId": "NOH",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "NOH",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "NOH",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "NEXT_ONE_MONTH": {
                    "dateId": "NOM",
                    "end": {
                        "dateId": "NOM",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "NOM",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "NOM",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "NEXT_ONE_QUARTER": {
                    "dateId": "NOQ",
                    "end": {
                        "dateId": "NOQ",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "NOQ",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "NOQ",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "NEXT_ONE_WEEK": {
                    "dateId": "NOW",
                    "end": {
                        "dateId": "NOW",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "NOW",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "NOW",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "NEXT_ONE_YEAR": {
                    "dateId": "NOY",
                    "end": {
                        "dateId": "NOY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "NOY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "NOY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "NEXT_WEEK": {
                    "dateId": "NW",
                    "end": {
                        "dateId": "NW",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "NW",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "NW",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "NINETY_DAYS_AGO": {
                    "dateId": "DAGO90",
                    "end": {
                        "dateId": "DAGO90",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "DAGO90",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "DAGO90",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "NINETY_DAYS_FROM_NOW": {
                    "dateId": "DFN90",
                    "end": {
                        "dateId": "DFN90",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "DFN90",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "DFN90",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "ONE_YEAR_BEFORE_LAST": {
                    "dateId": "OYBL",
                    "end": {
                        "dateId": "OYBL",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "OYBL",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "OYBL",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "PREVIOUS_FISCAL_QUARTERS_LAST_FISCAL_YEAR": {
                    "dateId": "PQLFY",
                    "end": {
                        "dateId": "PQLFY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "PQLFY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "PQLFY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "PREVIOUS_FISCAL_QUARTERS_THIS_FISCAL_YEAR": {
                    "dateId": "PQTFY",
                    "end": {
                        "dateId": "PQTFY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "PQTFY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "PQTFY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "PREVIOUS_MONTHS_LAST_FISCAL_HALF": {
                    "dateId": "PMLFH",
                    "end": {
                        "dateId": "PMLFH",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "PMLFH",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "PMLFH",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "PREVIOUS_MONTHS_LAST_FISCAL_QUARTER": {
                    "dateId": "PMLFQ",
                    "end": {
                        "dateId": "PMLFQ",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "PMLFQ",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "PMLFQ",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "PREVIOUS_MONTHS_LAST_FISCAL_YEAR": {
                    "dateId": "PMLFY",
                    "end": {
                        "dateId": "PMLFY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "PMLFY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "PMLFY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "PREVIOUS_MONTHS_SAME_FISCAL_HALF_LAST_FISCAL_YEAR": {
                    "dateId": "PMSFHLFY",
                    "end": {
                        "dateId": "PMSFHLFY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "PMSFHLFY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "PMSFHLFY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "PREVIOUS_MONTHS_SAME_FISCAL_QUARTER_LAST_FISCAL_YEAR": {
                    "dateId": "PMSFQLFY",
                    "end": {
                        "dateId": "PMSFQLFY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "PMSFQLFY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "PMSFQLFY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "PREVIOUS_MONTHS_THIS_FISCAL_HALF": {
                    "dateId": "PMTFH",
                    "end": {
                        "dateId": "PMTFH",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "PMTFH",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "PMTFH",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "PREVIOUS_MONTHS_THIS_FISCAL_QUARTER": {
                    "dateId": "PMTFQ",
                    "end": {
                        "dateId": "PMTFQ",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "PMTFQ",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "PMTFQ",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "PREVIOUS_MONTHS_THIS_FISCAL_YEAR": {
                    "dateId": "PMTFY",
                    "end": {
                        "dateId": "PMTFY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "PMTFY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "PMTFY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "PREVIOUS_ONE_DAY": {
                    "dateId": "OD",
                    "end": {
                        "dateId": "OD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "OD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "OD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "PREVIOUS_ONE_HALF": {
                    "dateId": "OH",
                    "end": {
                        "dateId": "OH",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "OH",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "OH",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "PREVIOUS_ONE_MONTH": {
                    "dateId": "OM",
                    "end": {
                        "dateId": "OM",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "OM",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "OM",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "PREVIOUS_ONE_QUARTER": {
                    "dateId": "OQ",
                    "end": {
                        "dateId": "OQ",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "OQ",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "OQ",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "PREVIOUS_ONE_WEEK": {
                    "dateId": "OW",
                    "end": {
                        "dateId": "OW",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "OW",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "OW",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "PREVIOUS_ONE_YEAR": {
                    "dateId": "OY",
                    "end": {
                        "dateId": "OY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "OY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "OY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "PREVIOUS_ROLLING_HALF": {
                    "dateId": "PRH",
                    "end": {
                        "dateId": "PRH",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "PRH",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "PRH",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "PREVIOUS_ROLLING_QUARTER": {
                    "dateId": "PRQ",
                    "end": {
                        "dateId": "PRQ",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "PRQ",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "PRQ",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "PREVIOUS_ROLLING_YEAR": {
                    "dateId": "PRY",
                    "end": {
                        "dateId": "PRY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "PRY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "PRY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "SAME_DAY_FISCAL_QUARTER_BEFORE_LAST": {
                    "dateId": "SDFQBL",
                    "end": {
                        "dateId": "SDFQBL",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "SDFQBL",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "SDFQBL",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "SAME_DAY_FISCAL_YEAR_BEFORE_LAST": {
                    "dateId": "SDFYBL",
                    "end": {
                        "dateId": "SDFYBL",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "SDFYBL",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "SDFYBL",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "SAME_DAY_LAST_FISCAL_QUARTER": {
                    "dateId": "SDLFQ",
                    "end": {
                        "dateId": "SDLFQ",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "SDLFQ",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "SDLFQ",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "SAME_DAY_LAST_FISCAL_YEAR": {
                    "dateId": "SDLFY",
                    "end": {
                        "dateId": "SDLFY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "SDLFY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "SDLFY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "SAME_DAY_LAST_MONTH": {
                    "dateId": "SDLM",
                    "end": {
                        "dateId": "SDLM",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "SDLM",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "SDLM",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "SAME_DAY_LAST_WEEK": {
                    "dateId": "SDLW",
                    "end": {
                        "dateId": "SDLW",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "SDLW",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "SDLW",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "SAME_DAY_MONTH_BEFORE_LAST": {
                    "dateId": "SDMBL",
                    "end": {
                        "dateId": "SDMBL",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "SDMBL",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "SDMBL",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "SAME_DAY_WEEK_BEFORE_LAST": {
                    "dateId": "SDWBL",
                    "end": {
                        "dateId": "SDWBL",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "SDWBL",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "SDWBL",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "SAME_FISCAL_HALF_LAST_FISCAL_YEAR": {
                    "dateId": "SFHLFY",
                    "end": {
                        "dateId": "SFHLFY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "SFHLFY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "SFHLFY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "SAME_FISCAL_HALF_LAST_FISCAL_YEAR_TO_DATE": {
                    "dateId": "SFHLFYTD",
                    "end": {
                        "dateId": "SFHLFYTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "SFHLFYTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "SFHLFYTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "SAME_FISCAL_QUARTER_FISCAL_YEAR_BEFORE_LAST": {
                    "dateId": "SFQFYBL",
                    "end": {
                        "dateId": "SFQFYBL",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "SFQFYBL",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "SFQFYBL",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "SAME_FISCAL_QUARTER_LAST_FISCAL_YEAR": {
                    "dateId": "SFQLFY",
                    "end": {
                        "dateId": "SFQLFY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "SFQLFY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "SFQLFY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "SAME_FISCAL_QUARTER_LAST_FISCAL_YEAR_TO_DATE": {
                    "dateId": "SFQLFYTD",
                    "end": {
                        "dateId": "SFQLFYTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "SFQLFYTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "SFQLFYTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "SAME_MONTH_FISCAL_QUARTER_BEFORE_LAST": {
                    "dateId": "SMFQBL",
                    "end": {
                        "dateId": "SMFQBL",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "SMFQBL",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "SMFQBL",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "SAME_MONTH_FISCAL_YEAR_BEFORE_LAST": {
                    "dateId": "SMFYBL",
                    "end": {
                        "dateId": "SMFYBL",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "SMFYBL",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "SMFYBL",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "SAME_MONTH_LAST_FISCAL_QUARTER": {
                    "dateId": "SMLFQ",
                    "end": {
                        "dateId": "SMLFQ",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "SMLFQ",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "SMLFQ",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "SAME_MONTH_LAST_FISCAL_QUARTER_TO_DATE": {
                    "dateId": "SMLFQTD",
                    "end": {
                        "dateId": "SMLFQTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "SMLFQTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "SMLFQTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "SAME_MONTH_LAST_FISCAL_YEAR": {
                    "dateId": "SMLFY",
                    "end": {
                        "dateId": "SMLFY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "SMLFY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "SMLFY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "SAME_MONTH_LAST_FISCAL_YEAR_TO_DATE": {
                    "dateId": "SMLFYTD",
                    "end": {
                        "dateId": "SMLFYTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "SMLFYTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "SMLFYTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "SAME_WEEK_FISCAL_YEAR_BEFORE_LAST": {
                    "dateId": "SWFYBL",
                    "end": {
                        "dateId": "SWFYBL",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "SWFYBL",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "SWFYBL",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "SAME_WEEK_LAST_FISCAL_YEAR": {
                    "dateId": "SWLFY",
                    "end": {
                        "dateId": "SWLFY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "SWLFY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "SWLFY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "SIXTY_DAYS_AGO": {
                    "dateId": "DAGO60",
                    "end": {
                        "dateId": "DAGO60",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "DAGO60",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "DAGO60",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "SIXTY_DAYS_FROM_NOW": {
                    "dateId": "DFN60",
                    "end": {
                        "dateId": "DFN60",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "DFN60",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "DFN60",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "TEN_DAYS_AGO": {
                    "dateId": "DAGO10",
                    "end": {
                        "dateId": "DAGO10",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "DAGO10",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "DAGO10",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "TEN_DAYS_FROM_NOW": {
                    "dateId": "DFN10",
                    "end": {
                        "dateId": "DFN10",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "DFN10",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "DFN10",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THIRTY_DAYS_AGO": {
                    "dateId": "DAGO30",
                    "end": {
                        "dateId": "DAGO30",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "DAGO30",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "DAGO30",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THIRTY_DAYS_FROM_NOW": {
                    "dateId": "DFN30",
                    "end": {
                        "dateId": "DFN30",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "DFN30",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "DFN30",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THIS_BUSINESS_WEEK": {
                    "dateId": "TBW",
                    "end": {
                        "dateId": "TBW",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "TBW",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "TBW",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THIS_FISCAL_HALF": {
                    "dateId": "TFH",
                    "end": {
                        "dateId": "TFH",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "TFH",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "TFH",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THIS_FISCAL_HALF_TO_DATE": {
                    "dateId": "TFHTD",
                    "end": {
                        "dateId": "TFHTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "TFHTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "TFHTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THIS_FISCAL_QUARTER": {
                    "dateId": "TFQ",
                    "end": {
                        "dateId": "TFQ",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "TFQ",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "TFQ",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THIS_FISCAL_QUARTER_TO_DATE": {
                    "dateId": "TFQTD",
                    "end": {
                        "dateId": "TFQTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "TFQTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "TFQTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THIS_FISCAL_YEAR": {
                    "dateId": "TFY",
                    "end": {
                        "dateId": "TFY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "TFY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "TFY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THIS_FISCAL_YEAR_TO_DATE": {
                    "dateId": "TFYTD",
                    "end": {
                        "dateId": "TFYTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "TFYTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "TFYTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THIS_MONTH": {
                    "dateId": "TM",
                    "end": {
                        "dateId": "TM",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "TM",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "TM",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THIS_MONTH_TO_DATE": {
                    "dateId": "TMTD",
                    "end": {
                        "dateId": "TMTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "TMTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "TMTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THIS_ROLLING_HALF": {
                    "dateId": "TRH",
                    "end": {
                        "dateId": "TRH",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "TRH",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "TRH",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THIS_ROLLING_QUARTER": {
                    "dateId": "TRQ",
                    "end": {
                        "dateId": "TRQ",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "TRQ",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "TRQ",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THIS_ROLLING_YEAR": {
                    "dateId": "TRY",
                    "end": {
                        "dateId": "TRY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "TRY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "TRY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THIS_WEEK": {
                    "dateId": "TW",
                    "end": {
                        "dateId": "TW",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "TW",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "TW",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THIS_WEEK_TO_DATE": {
                    "dateId": "TWTD",
                    "end": {
                        "dateId": "TWTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "TWTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "TWTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THIS_YEAR": {
                    "dateId": "TY",
                    "end": {
                        "dateId": "TY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "TY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "TY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THIS_YEAR_TO_DATE": {
                    "dateId": "TYTD",
                    "end": {
                        "dateId": "TYTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "TYTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "TYTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THREE_DAYS_AGO": {
                    "dateId": "DAGO3",
                    "end": {
                        "dateId": "DAGO3",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "DAGO3",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "DAGO3",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THREE_DAYS_FROM_NOW": {
                    "dateId": "DFN3",
                    "end": {
                        "dateId": "DFN3",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "DFN3",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "DFN3",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THREE_FISCAL_QUARTERS_AGO": {
                    "dateId": "FQB",
                    "end": {
                        "dateId": "FQB",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "FQB",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "FQB",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THREE_FISCAL_QUARTERS_AGO_TO_DATE": {
                    "dateId": "FQBTD",
                    "end": {
                        "dateId": "FQBTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "FQBTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "FQBTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THREE_FISCAL_YEARS_AGO": {
                    "dateId": "FYB",
                    "end": {
                        "dateId": "FYB",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "FYB",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "FYB",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THREE_FISCAL_YEARS_AGO_TO_DATE": {
                    "dateId": "FYBTD",
                    "end": {
                        "dateId": "FYBTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "FYBTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "FYBTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THREE_MONTHS_AGO": {
                    "dateId": "MB",
                    "end": {
                        "dateId": "MB",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "MB",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "MB",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "THREE_MONTHS_AGO_TO_DATE": {
                    "dateId": "MBTD",
                    "end": {
                        "dateId": "MBTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "MBTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "MBTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "TODAY": {
                    "dateId": "TODAY",
                    "end": {
                        "dateId": "TODAY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "TODAY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "TODAY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "TODAY_TO_END_OF_THIS_MONTH": {
                    "dateId": "TODAYTTM",
                    "end": {
                        "dateId": "TODAYTTM",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "TODAYTTM",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "TODAYTTM",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "TOMORROW": {
                    "dateId": "TOMORROW",
                    "end": {
                        "dateId": "TOMORROW",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "TOMORROW",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "TOMORROW",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "TWO_DAYS_AGO": {
                    "dateId": "DAGO2",
                    "end": {
                        "dateId": "DAGO2",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "DAGO2",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "DAGO2",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "TWO_DAYS_FROM_NOW": {
                    "dateId": "DFN2",
                    "end": {
                        "dateId": "DFN2",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "DFN2",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "DFN2",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "WEEK_AFTER_NEXT": {
                    "dateId": "WAN",
                    "end": {
                        "dateId": "WAN",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "WAN",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "WAN",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "WEEK_AFTER_NEXT_TO_DATE": {
                    "dateId": "WANTD",
                    "end": {
                        "dateId": "WANTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "WANTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "WANTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "WEEK_BEFORE_LAST": {
                    "dateId": "WBL",
                    "end": {
                        "dateId": "WBL",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "WBL",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "WBL",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "WEEK_BEFORE_LAST_TO_DATE": {
                    "dateId": "WBLTD",
                    "end": {
                        "dateId": "WBLTD",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "WBLTD",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "WBLTD",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                },
                "YESTERDAY": {
                    "dateId": "YESTERDAY",
                    "end": {
                        "dateId": "YESTERDAY",
                        "type": "end",
                        "value": "undefined"
                    },
                    "interval": {
                        "dateId": "YESTERDAY",
                        "type": "interval",
                        "value": "undefined"
                    },
                    "isRange": true,
                    "start": {
                        "dateId": "YESTERDAY",
                        "type": "start",
                        "value": "undefined"
                    },
                    "toJSON": "a function",
                    "toString": "a function",
                    "value": "undefined"
                }
            }
        },
        "SortLocale": {
            "count": 173,
            "sameAsName": [
                "ARABIC",
                "ARABIC_MATCH",
                "ARABIC_ABJ_SORT",
                "ARABIC_ABJ_MATCH",
                "ASCII7",
                "AZERBAIJANI",
                "BENGALI",
                "BIG5",
                "BINARY",
                "BULGARIAN",
                "CATALAN",
                "CROATIAN",
                "CZECH",
                "CZECH_PUNCTUATION",
                "DANISH",
                "DUTCH",
                "EBCDIC",
                "EEC_EURO",
                "EEC_EUROPA3",
                "ESTONIAN",
                "FINNISH",
                "FRENCH",
                "GERMAN",
                "GERMAN_DIN",
                "GBK",
                "GREEK",
                "HEBREW",
                "HKSCS",
                "HUNGARIAN",
                "ICELANDIC",
                "INDONESIAN",
                "ITALIAN",
                "LATIN",
                "LATVIAN",
                "LITHUANIAN",
                "MALAY",
                "NORWEGIAN",
                "POLISH",
                "PUNCTUATION",
                "ROMANIAN",
                "RUSSIAN",
                "SLOVAK",
                "SLOVENIAN",
                "SPANISH",
                "SWEDISH",
                "SWISS",
                "TURKISH",
                "UKRAINIAN",
                "UNICODE_BINARY",
                "VIETNAMESE",
                "WEST_EUROPEAN",
                "ARABIC_CI",
                "ARABIC_MATCH_CI",
                "ARABIC_ABJ_SORT_CI",
                "ARABIC_ABJ_MATCH_CI",
                "ASCII7_CI",
                "AZERBAIJANI_CI",
                "BENGALI_CI",
                "BIG5_CI",
                "BINARY_CI",
                "BULGARIAN_CI",
                "CATALAN_CI",
                "CROATIAN_CI",
                "CZECH_CI",
                "CZECH_PUNCTUATION_CI",
                "DANISH_CI",
                "DUTCH_CI",
                "EBCDIC_CI",
                "EEC_EURO_CI",
                "EEC_EUROPA3_CI",
                "ESTONIAN_CI",
                "FINNISH_CI",
                "FRENCH_CI",
                "GERMAN_CI",
                "GERMAN_DIN_CI",
                "GBK_CI",
                "GREEK_CI",
                "HEBREW_CI",
                "HKSCS_CI",
                "HUNGARIAN_CI",
                "ICELANDIC_CI",
                "INDONESIAN_CI",
                "ITALIAN_CI",
                "LATIN_CI",
                "LATVIAN_CI",
                "LITHUANIAN_CI",
                "MALAY_CI",
                "NORWEGIAN_CI",
                "POLISH_CI",
                "PUNCTUATION_CI",
                "ROMANIAN_CI",
                "RUSSIAN_CI",
                "SLOVAK_CI",
                "SLOVENIAN_CI",
                "SPANISH_CI",
                "SWEDISH_CI",
                "SWISS_CI",
                "TURKISH_CI",
                "UKRAINIAN_CI",
                "UNICODE_BINARY_CI",
                "VIETNAMESE_CI",
                "WEST_EUROPEAN_CI",
                "FRENCH_AI",
                "GERMAN_AI",
                "GERMAN_DIN_AI",
                "GBK_AI",
                "GREEK_AI",
                "HEBREW_AI",
                "HKSCS_AI",
                "HUNGARIAN_AI",
                "ICELANDIC_AI",
                "INDONESIAN_AI",
                "ITALIAN_AI",
                "LATIN_AI",
                "LATVIAN_AI",
                "LITHUANIAN_AI",
                "MALAY_AI",
                "NORWEGIAN_AI",
                "POLISH_AI",
                "PUNCTUATION_AI",
                "ROMANIAN_AI",
                "RUSSIAN_AI",
                "SLOVAK_AI",
                "SLOVENIAN_AI",
                "SPANISH_AI",
                "SWEDISH_AI",
                "SWISS_AI",
                "TURKISH_AI",
                "UKRAINIAN_AI",
                "UNICODE_BINARY_AI",
                "VIETNAMESE_AI",
                "WEST_EUROPEAN_AI",
                "CANADIAN_M",
                "DANISH_M",
                "FRENCH_M",
                "GENERIC_M",
                "JAPANESE_M",
                "KOREAN_M",
                "SPANISH_M",
                "THAI_M",
                "SCHINESE_RADICAL_M",
                "SCHINESE_STROKE_M",
                "SCHINESE_PINYIN_M",
                "TCHINESE_RADICAL_M",
                "CS_CZ",
                "DA_DK",
                "DE_DE",
                "EN",
                "EN_AU",
                "EN_CA",
                "EN_GB",
                "EN_US",
                "ES_AR",
                "ES_ES",
                "FI_FI",
                "FR_CA",
                "FR_FR",
                "HE_IL",
                "ID_ID",
                "IT_IT",
                "JA_JP",
                "KO_KR",
                "NL_NL",
                "NO_NO",
                "PT_BR",
                "RU_RU",
                "SV_SE",
                "TH_TH",
                "TR_TR",
                "VI_VN",
                "ZH_CN",
                "ZH_TW",
                "TCHINESE_STROKE_M"
            ],
            "type": "object",
            "values": {}
        },
        "Type": {
            "count": 28,
            "customNotPrinted": 2,
            "sameAsName": [],
            "type": "object",
            "values": {
                "ACTIVITY": "activity",
                "ADDRESS_BOOK": "addressbook",
                "AGENT_CONVERSATION": "agentconversation",
                "AGENT_MESSAGE": "agentmessage",
                "BUSINESS_EVENTS_PROCESSING_HISTORY": "businesseventsprocessinghistory",
                "CAMPAIGN_EVENT": "campaignevent",
                "COMMISSION_AUTHORIZATION_LINK": "commissionauthorizationlink",
                "COMPANY_PREFERENCE": "companypreference",
                "DUAL": "dual",
                "FLUX": "flux",
                "RECENT_ACTIVITY": "recentactivity",
                "RECENT_ACTIVITY_STATUS": "recentactivitystatus",
                "RECENT_ACTIVITY_TYPE": "recentactivitytype",
                "RECENT_RECORD": "recentrecord",
                "SEARCH_CAMPAIGN": "searchcampaign",
                "SITE_CATEGORY": "sitecategory",
                "SUITE_AGENT": "suiteagent",
                "SYSTEM_NOTE": "systemnote",
                "SYSTEM_NOTE2": "systemnote2",
                "SYSTEM_NOTE_FIELD": "systemnotefield",
                "TRANSACTION_ADDRESSBOOK": "transactionaddressbook",
                "TRANSACTION_BILLING_ADDRESSBOOK": "transactionbillingaddressbook",
                "TRANSACTION_PAYEE_ADDRESSBOOK": "transactionpayeeaddressbook",
                "TRANSACTION_RETURN_ADDRESSBOOK": "transactionreturnaddressbook",
                "TRANSACTION_SHIPPING_ADDRESSBOOK": "transactionshippingaddressbook",
                "USER_AUTHORIZATION_CONSENT": "userauthorizationconsent"
            }
        },
        "loaded": "success"
    },
    "N/record": {
        "Event": {
            "count": 37,
            "sameAsName": [
                "ERROR",
                "UPDATE_ALL",
                "HANDLE_CHANGE_CALL",
                "RECORD_INITIALIZED",
                "RECORD_SAVABLE",
                "RECORD_NOT_SAVABLE",
                "UPDATE_FIELD_VALUE",
                "UPDATE_FIELD_OPTIONS",
                "CREATE_SUBRECORD",
                "UPDATE_SUBRECORD",
                "REMOVE_SUBRECORD",
                "UPDATE_SUBLIST",
                "CREATE_LINE",
                "UPDATE_LINE",
                "INSERT_LINE",
                "REMOVE_LINE",
                "MOVE_LINE",
                "SELECT_LINE",
                "LINE_COMMITTABLE",
                "LINE_NOT_COMMITTABLE",
                "UPDATE_RELATED_RECORD_VIEW",
                "FIELD_IS_MANDATORY_CHANGE",
                "FIELD_IS_HIDDEN_CHANGE",
                "FIELD_IS_DISABLED_CHANGE",
                "FIELD_IS_VISIBLE_CHANGE",
                "FIELD_IS_DISPLAY_CHANGE",
                "FIELD_IS_READ_ONLY_CHANGE",
                "FIELD_LABEL_CHANGE",
                "SUBLIST_IS_DISPLAY_CHANGE",
                "SUBLIST_IS_HIDDEN_CHANGE",
                "SUBLIST_COLUMN_IS_DISABLED_CHANGE",
                "SUBLIST_COLUMN_IS_MANDATORY_CHANGE",
                "SUBLIST_COLUMN_IS_DISPLAY_CHANGE",
                "SUBLIST_COLUMN_LABEL_CHANGE",
                "VALIDATION_FAILED",
                "NOTIFY",
                "CONFIRM"
            ],
            "type": "object",
            "values": {}
        },
        "loaded": "success"
    },
    "N/recordContext": {
        "ContextType": {
            "count": 1,
            "sameAsName": ["LOCALIZATION"],
            "type": "object",
            "values": {}
        },
        "loaded": "success"
    },
    "N/runtime": {
        "ContextType": {
            "count": 42,
            "customNotPrinted": 1,
            "sameAsName": [
                "WEBSERVICES",
                "WEBSTORE",
                "AGENTICCOMMERCE",
                "PORTLET",
                "SCHEDULED",
                "SUITELET",
                "WORKFLOW",
                "USEREVENT",
                "ACTION",
                "DEBUGGER",
                "CLIENT",
                "RESTLET",
                "WEBAPPLICATION",
                "PAYMENTGATEWAY",
                "PAYMENTPOSTBACK",
                "CONSOLRATEADJUSTOR",
                "PROMOTIONS",
                "CUSTOMGLLINES",
                "ADVANCEDREVREC",
                "DATASETBUILDER",
                "WORKBOOKBUILDER",
                "BANKCONNECTIVITY",
                "FICONNECTIVITY",
                "FIPARSER",
                "BANKSTATEMENTPARSER",
                "PLATFORMEXTENSION",
                "RECORDACTION",
                "OCRPLUGIN",
                "CUSTOMTOOL",
                "SUBSCRIBERSCRIPT",
                "EVENTSUBSCRIBER",
                "NONE"
            ],
            "type": "object",
            "values": {
                "BUNDLE_INSTALLATION": "BUNDLEINSTALLATION",
                "CSV_IMPORT": "CSVIMPORT",
                "EMAIL_CAPTURE": "EMAILCAPTURE",
                "MAP_REDUCE": "MAPREDUCE",
                "REST_WEBSERVICES": "RESTWEBSERVICES",
                "SDF_INSTALLATION": "SDFINSTALLATION",
                "SHIPPING_PARTNERS": "SHIPPINGPARTNERS",
                "TAX_CALCULATION": "TAXCALCULATION",
                "USER_INTERFACE": "USERINTERFACE"
            }
        },
        "loaded": "success"
    },
    "N/workbook": {
        "ChildNodesSelector": {
            "count": 2,
            "sameAsName": [],
            "type": "object",
            "values": {
                "toJSON": "a function",
                "toString": "a function"
            }
        },
        "ComparisonType": {
            "count": 5,
            "sameAsName": [
                "EQUAL",
                "GREATER",
                "GREATER_OR_EQUAL",
                "LESS",
                "LESS_OR_EQUAL"
            ],
            "type": "object",
            "values": {}
        },
        "ConstantType": {
            "count": 11,
            "sameAsName": [
                "BOOLEAN",
                "NUMBER",
                "CURRENCY",
                "DATE",
                "DATE_TIME",
                "DECIMAL",
                "DURATION",
                "INTEGER",
                "RANGE",
                "TEXT",
                "RECORD_KEY"
            ],
            "type": "object",
            "values": {}
        },
        "Currency": {
            "count": 4,
            "namesAreThreeCapitals": true,
            "type": "object",
            "valuesAreTheNames": true
        },
        "DateTimeHierarchy": {
            "count": 2,
            "sameAsName": ["MONTH_BASED", "WEEK_BASED"],
            "type": "object",
            "values": {}
        },
        "DateTimeProperty": {
            "count": 7,
            "sameAsName": [
                "YEAR",
                "QUARTER",
                "MONTH",
                "WEEK_OF_YEAR",
                "DAY_OF_MONTH",
                "DATE"
            ],
            "type": "object",
            "values": {
                "DAY_OF_WEEK": "DAY_OF_MONTH"
            }
        },
        "DescendantOrSelfNodesSelector": {
            "count": 2,
            "sameAsName": [],
            "type": "object",
            "values": {
                "toJSON": "a function",
                "toString": "a function"
            }
        },
        "ExpressionType": {
            "count": 31,
            "sameAsName": [
                "AND",
                "ANY_OF",
                "BETWEEN",
                "CHILD_OF",
                "COMPARE",
                "CONSTANT",
                "CURRENCY_CONVERSION",
                "DATASET_COLUMN",
                "DATE_RANGE_SELECTOR_ID",
                "DATE_SELECTOR_ID",
                "DATE_TIME_PROPERTY",
                "DIVIDE",
                "EQUALS",
                "FIELD",
                "HIERARCHY",
                "HIERARCHY_TO_TEXT",
                "IF",
                "IN_RANGE",
                "IS_NULL",
                "LAMBDA",
                "MEASURE_VALUE",
                "MINUS",
                "MULTIPLY",
                "NOT",
                "OR",
                "PLUS",
                "RECORD_DISPLAY_VALUE",
                "RECORD_KEY",
                "SIMPLE_CONSOLIDATE",
                "TRANSLATE",
                "TRUNCATE_DATE_TIME"
            ],
            "type": "object",
            "values": {}
        },
        "TemporalUnit": {
            "count": 15,
            "sameAsName": [
                "NANOS",
                "MICROS",
                "MILLIS",
                "SECONDS",
                "MINUTES",
                "HOURS",
                "HALF_DAYS",
                "DAYS",
                "WEEKS",
                "MONTHS",
                "YEARS",
                "DECADES",
                "CENTURIES",
                "ERA"
            ],
            "type": "object",
            "values": {
                "MILLENIA": " MILLENIA"
            }
        },
        "loaded": "success"
    }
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

Every enum read exists, and every module loaded. `sameAsName` lists the names whose value is the name itself; `values` holds the rest.

What to know before copying a list:

- **`query.Type` is not complete.** It has 28 entries here. The type definitions repository counted [80, 78 and 97](https://github.com/headintheclouddev/typings-suitescript-2.1/blob/60d2b652fe1ca712d1e58b638285d54324ee5cf1/verification/results/query-type-order-release.md) under roles with other permissions, so the enum depends on the role. The run with 97 lists `ORDERS_AND_RETURNS` and `SALES_ORDER`, which neither this output nor the type definitions have. This probe declares no permission. Later: [query-type-members](query-type-members.md) and [query-type-members-more](query-type-members-more.md) read the enum with transaction, entity and item permissions, and the first has both names; an Administrator had 461 members ([query-type-members-administrator](query-type-members-administrator.md)).
- **Four entries are counted, not printed** (`customNotPrinted`: one in `error.Type`, two in `query.Type`, one in `runtime.ContextType`), because the probe withholds any name that looks like a custom object's script id. They may be standard entries. The type definitions have exactly one name of that form in `error.Type` (`INVALID_CUSTOM_VIEW_VALUE`) and one in `runtime.ContextType` (`CUSTOM_MASSUPDATE`), and each is the only name of its enum in the type definitions that the output lacks, so those two are probably the withheld entries (inferred, not seen). In `query.Type` 15 names have that form (such as `CUSTOMER_CATEGORY` and `CUSTOM_LIST`), so this output cannot tell which its two are. Later: they are probably `CUSTOM_LIST` and `CUSTOM_RECORD_TYPE`, the only names of that form that both later runs have (inferred, not seen).
- **The two `Currency` enums** depend on the account, so only their count and shape are given.
- **Not enums:** `i18n.PhoneFieldMaxLength` is the string `"32"` and `i18n.SubsidiaryCountry` the string `"US"`. `workbook.ChildNodesSelector` and `DescendantOrSelfNodesSelector` are objects with only `toJSON` and `toString`. The entries of `query.RelativeDateRange` are objects with methods.
- **Odd values, as returned:** `workbook.DateTimeProperty.DAY_OF_WEEK` is `"DAY_OF_MONTH"`, `workbook.TemporalUnit.MILLENIA` is `" MILLENIA"` with a leading space, and `query.Operator.EXCLUDE_ANY` is `"MN_EXCLUDE_ALL"` while `EXCLUDE_ALL` is `"MN_EXCLUDE"`.

**Against the type definitions** (`@hitc/netsuite-types` 2026.2.11), no value differs for a name both have. But 71 names that exist at runtime are missing from enums this plugin reads from the type definitions: 49 in `error.Type`, 9 in `query.Type`, 5 in `i18n.Country`, 4 in `query.SortLocale` and 4 in `runtime.ContextType` (`AGENTICCOMMERCE`, `CUSTOMTOOL`, `EVENTSUBSCRIBER`, `SUBSCRIBERSCRIPT`). `noInvalidEnumMember` (`warn`, in `strict`) reported these valid names up to 2.1.2, and no longer does. It would still report a withheld entry of `error.Type` or `runtime.ContextType` that the type definitions lack. Later: it no longer checks `query.Type` or `i18n.Currency` at all. The members of `query.Type` changed with the role's permissions in our runs, and [Oracle's page](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1510878994.html) says they also depend on the account and its enabled features, which was not tested; the type definitions say the currencies depend on the company.

It ran in a RESTlet. [module-enum-entries-writing](module-enum-entries-writing.md) has the enums of `N/action` and `N/sftp`.

## Decision

C-032 cites this page for the values. The 71 names became enum-member gaps in `scripts/typings-gaps.ts`, so `noInvalidEnumMember` does not report them. Later: the nine of `query.Type` are no longer gaps, since the rule does not check that enum; the other 62 are. Oracle's pages list eight of them, the four in [`query.SortLocale`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_1530819885.html) and four of the five in [`i18n.Country`](https://docs.oracle.com/en/cloud/saas/netsuite/ns-online-help/section_158626866748.html) (all but `defaultCountry`), and none of the others ([#406](https://github.com/nemchik/biome-plugin-suitescript/issues/406)); `test/typings.test.ts` compares the gaps with the results above. Whether to report them to the type definitions project is for the maintainer to decide.

There is no `module-enum-entries.expect.json`: the output depends on the role, on the account's currencies and on the release.
