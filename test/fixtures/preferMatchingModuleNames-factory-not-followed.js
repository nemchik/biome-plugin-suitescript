// Nothing is reported: a `let` may hold another function, and nothing follows the others.
let factory = (rec) => rec;
define(["N/record"], factory);
define(["N/record"], ((rec) => rec));
define(["N/record"], wrap((rec) => rec));

const modules = ["N/record"];
const named = (rec) => rec;
define(modules, named);
