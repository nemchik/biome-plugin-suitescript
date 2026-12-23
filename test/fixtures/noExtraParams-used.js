// Each line has one extra parameter, and the last name on it is how the code treats it.
// Used, so noExtraParams reports it: any reference counts, as it does for Biome.
define(["N/log"], (log, read) => [log, read]);
define(["N/log"], (log, _underscore) => [log, _underscore]);
define(["N/log"], (log, assigned) => { assigned = log; });
define(["N/log"], (log, incremented) => { log.debug("t", "d"); incremented++; });
define(["N/log"], (log, nested) => { const f = () => () => nested; return [f, log]; });
define(["N/log"], (log, withDefault = 1) => [log, withDefault]);
define(["N/log"], (log, { destructured }) => [log, destructured]);
define(["N/log"], (log, { renamed: local }) => [log, local]);
define(["N/log"], (log, [element]) => [log, element]);
define(["N/log"], (log, { first, second }) => [log, first, second]);
define(["N/log"], (log, typeofed) => [log, typeof typeofed]);
define(["N/log"], (log, shorthand) => ({ log, shorthand }));
define(["N/log"], function (log, inFunction) { return [log, inFunction]; });
define(["N/log"], async (log, inAsync) => [log, inAsync]);
define([], bare => bare);
define("name", ["N/log"], (log, named) => [log, named]);
