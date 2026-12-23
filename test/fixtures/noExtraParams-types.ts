// A use in a type counts, as it does for Biome. The last line's parameter is unused.
define(["N/log"], (log: any, inTypeof: any) => { let x: typeof inTypeof; return [log, x]; });
define(["N/log"], (log: any, inGuard: any): inGuard is string => !!log);
define(["N/log"], (log: any, optional?: any) => [log, optional]);
define(["N/log"], (log: any, unused?: any) => log);
