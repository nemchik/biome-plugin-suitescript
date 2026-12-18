/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define([], () => {
  const pageInit = () => {
    // Reported: a window's own messages, read without an origin check.
    addEventListener("message", (e) => process(e.data));
    onmessage = (e) => process(e.data);
    self.addEventListener("message", (e) => process(e.data));
    window.parent.addEventListener("message", (e) => process(e.data));
    const frame = document.getElementById("child");
    frame.contentWindow.addEventListener("message", (e) => process(e.data));
    window.onmessage = (e) => process(e.data);

    // Left alone: a worker, a channel port or a broadcast channel only gets
    // messages from this page's own code, so no origin check applies.
    const worker = new Worker("/worker.js");
    worker.onmessage = (e) => process(e.data);
    worker.addEventListener("message", (e) => process(e.data));
    const shared = new SharedWorker("/shared.js");
    shared.port.onmessage = (e) => process(e.data);
    const channel = new MessageChannel();
    channel.port1.onmessage = (e) => process(e.data);
    const { port2 } = new MessageChannel();
    port2.addEventListener("message", (e) => process(e.data));
    const broadcast = new BroadcastChannel("updates");
    broadcast.onmessage = (e) => process(e.data);
    // Left alone: a receiver the rule cannot identify.
    somethingElse.addEventListener("message", (e) => process(e.data));
  };

  function process(data) {
    return data;
  }

  return { pageInit };
});
