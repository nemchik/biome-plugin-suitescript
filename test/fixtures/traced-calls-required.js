// Reported: a module that `require` loads, one put in a variable first, and an import.
import * as search from "N/search";

const https = require("N/https");
const load = () => search;

export function send() {
  https.get({ url: "http://a.example" });
  search.create({ type: "SalesOrd" });
  load().create({ type: "SalesOrd" }); // not reported: what a function of the file returns
}
