// Biome's fix for an unused parameter adds one underscore, so one is accepted.
define(["N/record", "N/ui/serverWidget"], (_record, _serverWidget) => ({}));
define(["N/record", "N/ui/serverWidget"], (record, serverWidget) => ({ record, serverWidget }));
// Reported: two underscores, one after the name, and another name with one.
define(["N/record", "N/search", "N/file"], (__record, search_, _f) => ({}));
