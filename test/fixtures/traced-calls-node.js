// Not reported: `https` is Node's own.
import https from "node:https";

https.request({ host: "127.0.0.1", headers: { Host: "a.example", x_trace: "1" } });
https.get({ url: "http://a.example" });
