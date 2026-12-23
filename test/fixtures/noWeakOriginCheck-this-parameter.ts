/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
// A listener with a TypeScript `this` parameter, whose type may have parameters of its own.
define([], () => {
  const pageInit = () => {
    // Reported: it never reads the origin.
    window.addEventListener("message", function (this: any, event: any) {
      window.name = event.data;
    });
    window.addEventListener("message", function (this: (self: any) => void, event: any) {
      window.name = event.data;
    });
    // Reported: a substring check.
    window.addEventListener("message", function (this: any, event: any) {
      if (event.origin.includes("company.com")) window.name = event.data;
    });
    // Left alone.
    window.addEventListener("message", function (this: any, event: any) {
      if (event.origin === "https://app.company.com") window.name = event.data;
    });
  };
  return { pageInit };
});
