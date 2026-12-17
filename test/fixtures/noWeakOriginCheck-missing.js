/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define([], () => {
  const TRUSTED = "https://app.company.com";

  const pageInit = () => {
    // Reported: the OWASP skill's BAD listeners, which read the data and never the origin.
    window.addEventListener("message", (e) => {
      process(e.data);
    });
    window.addEventListener("message", function (event) {
      const data = JSON.parse(event.data);
      process(data);
    });
    window.addEventListener("message", ({ data }) => process(data));
    window.addEventListener("message", onMessage);
    window.onmessage = (msg) => process(msg.data);

    // Left alone: the origin is checked (exactly, or by an anchored regex).
    window.addEventListener("message", (e) => {
      if (e.origin !== TRUSTED) return;
      process(e.data);
    });
    window.addEventListener("message", ({ origin, data }) => {
      if (/^https:\/\/app\.company\.com$/.test(origin)) process(data);
    });
    window.addEventListener("message", (event) => {
      const { origin } = event;
      if (origin === TRUSTED) process(event.data);
    });
    // Left alone: the sender is compared with a known window.
    window.addEventListener("message", (event) => {
      if (event.source !== window.parent) return;
      process(event.data);
    });
    // Left alone: the whole event goes to a function that may check it.
    window.addEventListener("message", (event) => handle(event));
    // Left alone: no event is read.
    window.addEventListener("message", () => process("ping"));
    // Left alone: a handler defined elsewhere, and a listener for another event.
    window.addEventListener("message", window.externalHandler);
    document.addEventListener("click", (e) => process(e.data));
  };

  function onMessage(event) {
    process(event.data);
  }

  function handle(event) {
    if (event.origin === TRUSTED) process(event.data);
  }

  function process(data) {
    return data;
  }

  return { pageInit };
});
