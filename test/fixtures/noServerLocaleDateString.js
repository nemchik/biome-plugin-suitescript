/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(["N/format"], (format) => {
  const get = (params) => {
    const when = new Date(params.when);
    const amount = 1234.5;
    return {
      // Reported: no explicit timeZone, so the server's zone, not the user's.
      date: when.toLocaleDateString(),
      time: when.toLocaleTimeString("en-US"),
      both: when.toLocaleString("de-DE", { dateStyle: "long" }),
      now: new Date().toLocaleString(),
      other: params.date.toLocaleDateString(),

      // Left alone: an explicit timeZone, N/format, options not known here,
      // and a toLocaleString that is not a Date's.
      zoned: when.toLocaleString("en-US", { timeZone: "America/New_York" }),
      zonedDate: when.toLocaleDateString(undefined, { timeZone: "UTC" }),
      formatted: format.format({ type: format.Type.DATETIME, value: when }),
      spread: when.toLocaleDateString("en-US", { ...params.options }),
      passed: when.toLocaleTimeString("en-US", params.options),
      number: amount.toLocaleString(),
      unknown: params.value.toLocaleString(),
    };
  };
  return { get };
});
