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

/** Module to function to option to the closed enum it takes, such as `N/file.Encoding`. */
export type OptionEnums = Record<
  string,
  Record<string, Record<string, string>>
>;

/**
 * Enum, such as `N/file.Encoding`, to the run-time value of each member. The value is null
 * when it is unknown, because the type definitions do not give it.
 */
export type EnumValues = Record<string, Record<string, string | number | null>>;
