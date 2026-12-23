// An `ns-at=` whose value is not in the source, or that is not in a NetSuite URL. Nothing
// is reported.
define(["N/https", "N/runtime"], (https, runtime) => {
  const token = runtime.getCurrentScript().getParameter({ name: "custscript_token" });
  const urls = [
    `&compid=1234567&ns-at=${token}`,
    "&compid=1234567&ns-at=" + token,
    "&compid=1234567&ns-at=",
    "&compid=1234567&ns-at=[...anti-tampering...]",
    "&compid=1234567&ns-at=YOUR_VALUE_GOES_HERE",
    "&compid=1234567&columns-at=AAa1b2c3D4e5F6-a7B8_c9D0",
    "&compid=1234567&ns-at-x=AAa1b2c3D4e5F6-a7B8_c9D0",
    "https://cdn.example.com/a?compid=1234567&ns-at=AAa1b2c3D4e5F6-a7B8_c9D0",
    "&ns-at=AAa1b2c3D4e5F6-a7B8_c9D0",
  ];
  urls.forEach((url) => https.get({ url }));
});
