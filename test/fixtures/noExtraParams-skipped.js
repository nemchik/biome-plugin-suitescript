// Extra parameters that neither noExtraParams nor Biome's noUnusedFunctionParameters
// reports: unused and marked with an underscore, unused without parentheses, and a rest
// parameter, which is an empty array.
define(["N/log"], (log, _marked) => log);
define([], bare => 1);
define(["N/log"], (log, ...rest) => [log, rest]);
