/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define([], () => {
  const pageInit = () => {
    // Left alone: a client script runs in the user's browser and time zone.
    window.document.title = new Date().toLocaleDateString();
  };
  return { pageInit };
});
