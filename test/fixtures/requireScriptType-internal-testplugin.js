// NetSuite's tag value list names testplugin, but it is an internal value, not a real
// script type, so it stays invalid (maintainer decision, 2026-12-20).
/**
 * @NApiVersion 2.1
 * @NScriptType testplugin
 */
define([], () => ({
  x() {},
}));
