// Module names fixed in the source. Nothing is reported.
const LIBRARY = "./library";
/** A plain template and a const that holds another const. */
const TEMPLATE = `./template`;
const ALIAS = LIBRARY;
const NAMES = ["N/record", `N/search`, LIBRARY];
define(["N/log"], (log) => {
  const LOCAL = ["./local"];
  log.debug("names", LOCAL.join());
  require(`N/record`);
  require(LIBRARY);
  require(TEMPLATE);
  require((ALIAS));
  require([LIBRARY, `N/search`, TEMPLATE], () => {});
  require(NAMES, () => {});
  require(LOCAL, () => {});
  require([], () => {});
});
