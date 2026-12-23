// The `require` a `define` with no dependency list passes its factory: reported.
define((require) => {
  const helper = require("./helper.js");
  return { helper };
});
