define(["require", "N/file", "./lib.js", "https://example.com/web.js"], (req, file, lib, web) => {
  const names = ["main.js"];
  require(["./helper.js", "N/file", '../other.js', "./plain"], (helper, _file, other) => {
    const inner = ["inner.js"];
    return { helper, inner, other };
  });
  const single = require("./single.js");
  const provided = req(["./provided.js"], () => file.load({ id: "SuiteScripts/data.js" }));
  require(["https://example.com/a.js", "HTTP://example.com/b.js", "//example.com/c.js"], () => {});
  require("https://example.com/d.js");
  return { lib, names, provided, single, web };
});
