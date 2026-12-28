// The shape of the data generated from @hitc/netsuite-types (see typings-data.ts and enum-data.ts).

/** One way to call a function: the options it requires and every option it knows. */
export type Alternative = [required: string[], known: string[], open?: 1];

export interface ModuleTypings {
  /** Function name to its call shapes; 0 when its options cannot be worked out. */
  functions: Record<string, Alternative[] | 0>;
  enums: Record<string, string[]>;
  /** Runtime exports, or undefined when the module re-exports everything (so it cannot be listed). */
  exports?: string[];
  /** Runtime exports the type definitions tag `@deprecated`, with the tag's text. */
  deprecated?: Record<string, string>;
  /** Function name to the options its type tags `@deprecated`, with the tag's text. */
  deprecatedOptions?: Record<string, Record<string, string>>;
}

export type Typings = Record<string, ModuleTypings>;

/** Module to function to option to the closed enum it takes, such as `N/file.Encoding`: no string but its values fits the type. */
export type OptionEnums = Record<
  string,
  Record<string, Record<string, string>>
>;

/**
 * An enum's members and the run-time value the type definitions give each, or null when they
 * give none. A results page may record the value of a null one (scripts/typings-gaps.ts cites
 * the page of each member the type definitions lack).
 */
export type EnumMembers = Record<string, string | number | null>;

/**
 * Enum, such as `N/file.Encoding`, to its members. No one list is right for `N/query.Type` and
 * `N/format/i18n.Currency` (src/rules/noInvalidEnumMember.ts).
 */
export type EnumValues = Record<string, EnumMembers>;
