/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define([], () => {
  const TRUSTED = "https://app.company.com";
  const LOOSE = /company\.com/;
  const ANCHORED = /^https:\/\/(app|portal)\.company\.com$/;

  const pageInit = () => {
    // Reported: includes, indexOf and unanchored regexes on a message origin.
    window.addEventListener("message", (event) => {
      if (event.origin.includes("company.com")) process(event.data);
    });
    window.addEventListener("message", function (e) {
      if (e.origin.indexOf("company.com") !== -1) process(e.data);
      if (/company\.com/.test(e.origin)) process(e.data);
      if (LOOSE.test(e.origin)) process(e.data);
      if (/^https:\/\/app\.company\.com/.test(e.origin)) process(e.data);
      if (e.origin.match(/company\.com$/)) process(e.data);
    });
    window.addEventListener("message", ({ origin, data }) => {
      if (origin.includes("company.com")) process(data);
    });
    window.addEventListener("message", onMessage);
    window.onmessage = (msg) => {
      const from = msg.origin;
      if (from.includes("company.com")) process(msg.data);
    };

    // Left alone: exact and anchored checks.
    window.addEventListener("message", (event) => {
      if (event.origin !== TRUSTED) return;
      if (!ANCHORED.test(event.origin)) return;
      if (!/^https:\/\/app\.company\.com$|^https:\/\/portal\.company\.com$/.test(event.origin)) return;
      if ([TRUSTED].includes(event.origin)) process(event.data);
    });

    // Left alone: an origin that is not a message event's.
    if (window.location.origin.includes("sandbox")) process("sb");
    document.addEventListener("click", (event) => {
      if (event.origin && event.origin.includes("x")) process("x");
    });
  };

  function onMessage(event) {
    if (event.origin.includes("company.com")) process(event.data);
  }

  function process(data) {
    return data;
  }

  return { pageInit };
});
