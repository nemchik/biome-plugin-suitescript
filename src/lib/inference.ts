// Pure logic shared by the Biome rules. No imports from Biome or Node.
import { SCRIPT_TYPES, type ScriptType } from "./script-types.ts";

export const ALL_ENTRY_POINTS = new Set(
  SCRIPT_TYPES.flatMap((t) => t.entryPoints),
);

// Names that commonly appear in ordinary library modules. A module that only
// returns these is not treated as a script, so libraries are never flagged.
export const GENERIC_ENTRY_POINTS = new Set([
  "get",
  "post",
  "put",
  "delete",
  "map",
  "reduce",
  "run",
  "render",
  // Financial institution plug-in entry points with names a library may use.
  "getAccounts",
  "getTransactionData",
  "parseData",
]);

export function typeByName(name: string): ScriptType | undefined {
  return SCRIPT_TYPES.find((t) => t.name.toLowerCase() === name.toLowerCase());
}

/** Extra requirements on top of "returns at least one entry point of the type". */
function missingRequired(type: ScriptType, names: string[]): string[] {
  if (type.name === "MapReduceScript") {
    const missing: string[] = [];
    if (!names.includes("getInputData")) missing.push("getInputData");
    if (!names.includes("map") && !names.includes("reduce"))
      missing.push("map or reduce");
    return missing;
  }
  return [];
}

// Entry points SuiteScript 1.0 named differently, by the script type that renamed them.
// Oracle upgrade skill (Tier 1), references/script-type-changes.md, Client Script
// gotchas: "The `recalc` event type was **renamed** to `sublistChanged`; the function
// name in the return object must use the new name". SKILL.md: "`recalc(type)` |
// `sublistChanged(context)` | ... **renamed**". A returned `recalc` is never called,
// so the handler silently stops running. Verified (2026.2): NetSuite does not count
// `recalc` as a client entry point (a 2.1 client script returning only `recalc` is
// refused, "must implement one script type function":
// docs/verification/results/client-recalc-entry-point.md), and a returned `recalc` was
// never called on a Quote whose item sublist changed its total, while `sublistChanged`
// fired each time (docs/verification/results/client-recalc-not-called.md).
const RENAMED_ENTRY_POINTS: Record<string, Record<string, string>> = {
  ClientScript: { recalc: "sublistChanged" },
};

function renamedProblems(type: ScriptType, names: string[]): string[] {
  const renamed = RENAMED_ENTRY_POINTS[type.name] ?? {};
  return names
    .filter((n) => Object.hasOwn(renamed, n))
    .map(
      (n) =>
        `${type.name} entry point '${n}' is SuiteScript 1.0 and is never called; return it as '${renamed[n]}'.`,
    );
}

export interface Inferred {
  known: string[];
  types: ScriptType[];
}

/**
 * Infers the script type from the entry points a module returns.
 *
 * Returns undefined for libraries (nothing distinctive returned). Otherwise
 * `types` are the script types that could own every known entry point; empty
 * `types` means the entry points are mixed.
 */
export function inferScriptType(returnedNames: string[]): Inferred | undefined {
  const known = [...new Set(returnedNames)].filter((n) =>
    ALL_ENTRY_POINTS.has(n),
  );
  if (!known.some((n) => !GENERIC_ENTRY_POINTS.has(n))) return undefined;
  const types = SCRIPT_TYPES.filter((t) =>
    known.every((n) => t.entryPoints.includes(n)),
  );
  return { known, types };
}

/**
 * Problems with an inferred script type, as messages. Empty when valid. No entry point is
 * reported as missing unless `complete`: the module may return others that cannot be read.
 */
export function inferredProblems(
  returnedNames: string[],
  complete = true,
): string[] {
  const inferred = inferScriptType(returnedNames);
  if (!inferred) return [];
  if (inferred.types.length === 0) {
    return [
      `Entry points ${inferred.known.join(", ")} do not belong to a single script type.`,
    ];
  }
  const names = [...new Set(returnedNames)];
  const renamed =
    inferred.types.length === 1 && inferred.types[0]
      ? renamedProblems(inferred.types[0], names)
      : [];
  if (!complete) return renamed;
  const failures = inferred.types.map((type) => ({
    missing: missingRequired(type, names),
    type,
  }));
  if (failures.some((f) => f.missing.length === 0)) return renamed;
  const first = failures[0];
  return first
    ? [
        ...renamed,
        `${first.type.name} requires entry point ${first.missing.join(" and ")}.`,
      ]
    : renamed;
}

/**
 * Problems with a script type declared by `@NScriptType`, given what is returned, and
 * whether that is `complete` (inferredProblems).
 */
export function declaredProblems(
  typeName: string,
  returnedNames: string[],
  complete = true,
): string[] {
  const type = typeByName(typeName);
  if (!type || type.entryPoints.length === 0) return [];
  const names = [...new Set(returnedNames)];
  const foreign = names.filter(
    (n) =>
      ALL_ENTRY_POINTS.has(n) &&
      !type.entryPoints.includes(n) &&
      !GENERIC_ENTRY_POINTS.has(n),
  );
  const problems: string[] = renamedProblems(type, names);
  if (foreign.length) {
    problems.push(
      `@NScriptType ${type.name} does not support returned entry point${foreign.length > 1 ? "s" : ""} ${foreign.join(", ")}.`,
    );
  }
  if (!complete) return problems;
  if (!names.some((n) => type.entryPoints.includes(n))) {
    if (!foreign.length)
      problems.push(`Return at least one valid ${type.name} entry point.`);
  } else {
    const missing = missingRequired(type, names);
    if (missing.length)
      problems.push(
        `${type.name} requires entry point ${missing.join(" and ")}.`,
      );
  }
  return problems;
}
