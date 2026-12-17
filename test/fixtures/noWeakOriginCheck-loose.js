/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
define([], () => {
  const ANY_HTTPS = /^https:\/\/.*$/;

  const pageInit = () => {
    window.addEventListener("message", (event) => {
      // Reported: anchored, but any host matches.
      if (!ANY_HTTPS.test(event.origin)) return;
      if (!/^https:\/\/.*company\.com$/.test(event.origin)) return;
      // Reported: an unescaped dot matches https://app-company.com.
      if (!/^https:\/\/app.company\.com$/.test(event.origin)) return;
      // Reported: not anchored on https:// (P06's fix).
      if (!/^http:\/\/app\.company\.com$/.test(event.origin)) return;
      if (!/^.+\.company\.com$/.test(event.origin)) return;
      if (!/^HTTP:\/\/APP\.COMPANY\.COM$/i.test(event.origin)) return;

      // Left alone: the skill's GOOD patterns.
      if (!/^https:\/\/[a-z0-9\-]+\.netsuite\.com$/.test(event.origin)) return;
      if (!/^https:\/\/(app|portal|admin)\.company\.com$/.test(event.origin))
        return;
      if (!/^(?:https:\/\/a\.company\.com|https:\/\/b\.company\.com)$/.test(event.origin))
        return;
      if (!/^https:\/\/app\.company\.com(:\d+)?$/.test(event.origin)) return;
      // Left alone: the i flag makes HTTPS match https.
      if (!/^HTTPS:\/\/APP\.COMPANY\.COM$/i.test(event.origin)) return;
      process(event.data);
    });
  };

  function process(data) {
    return data;
  }

  return { pageInit };
});
