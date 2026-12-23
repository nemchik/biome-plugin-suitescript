// Each line has one extra parameter that nothing uses. Biome's noUnusedFunctionParameters
// reports it, and noExtraParams does not.
define(["N/log"], (log, plain) => log);
define(["N/log"], function (log, inFunction) { return log; });
define(["N/log"], async (log, inAsync) => log);
define(["N/log"], (log, withDefault = 1) => log);
define(["N/log"], (log, { destructured }) => log);
define(["N/log"], (log, { callback = (inner) => inner }) => log);
define(["N/log"], (log, [element]) => log);
define(["N/log"], function (log, redeclared) { var redeclared = 1; return [log, redeclared]; });
define(["N/log"], function (log, viaArguments) { return [log, arguments[1]]; });
define([], (parenthesized) => 1);
