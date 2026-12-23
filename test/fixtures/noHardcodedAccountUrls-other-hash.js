// An `h=` that is not a NetSuite access hash, or whose value is not in the source. Nothing
// is reported.
define(["N/https", "N/runtime"], (https, runtime) => {
  const hash = runtime.getCurrentScript().getParameter({ name: "custscript_hash" });
  const urls = [
    "https://images.example.com/a.png?w=100&h=200",
    "?c=1234567&w=100&h=200",
    "&c=1234567&h=12345678901234567890",
    "&c=1234567&h=ffffff",
    "&c=1234567&h=headerheightinpixels",
    `&c=1234567&h=${hash}`,
    "&c=1234567&h=" + hash,
    "https://cdn.example.com/a?c=1234567&h=a1b2c3d4e5f6a7b8c9d0",
    "https://cdn.example.com/a?v=1&h=a1b2c3d4e5f6a7b8c9d0",
    "https://www.media.nl/article?h=a1b2c3d4e5f6a7b8c9d0",
    "https://www.media.nl/article?id=" + hash + "&h=a1b2c3d4e5f6a7b8c9d0",
    "&h=a1b2c3d4e5f6a7b8c9d0",
    "&c=red&h=a1b2c3d4e5f6a7b8c9d0",
    "&width=a1b2c3d4e5f6a7b8c9d0",
  ];
  urls.forEach((url) => https.get({ url }));
});
