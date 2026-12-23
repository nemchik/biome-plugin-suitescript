// Every ns-at value and account id is invented. Each line with a comment has a value that is
// reported, whole or in the last part of a URL built from parts.
define(["N/https"], (https) => {
  const id = 1;
  const account = "x";
  const suitelet =
    "https://1234567.extforms.netsuite.com/app/site/hosting/scriptlet.nl?script=1&deploy=1&compid=1234567&ns-at=AAa1b2c3D4e5F6-a7B8_c9D0"; // whole
  const html = '<a href="/app/site/hosting/scriptlet.nl?script=1&amp;deploy=1&amp;ns-at=AAa1b2c3D4e5F6-a7B8_c9D0">'; // whole
  const joined = "/app/site/hosting/scriptlet.nl?script=" + id + "&ns-at=AAa1b2c3D4e5F6-a7B8_c9D0"; // both parts
  const template = `/app/site/hosting/scriptlet.nl?script=${id}&deploy=1&ns-at=AAa1b2c3D4e5F6-a7B8_c9D0`; // both parts
  const query = "?script=" + id + "&compid=" + account + "&ns-at=AAa1b2c3D4e5F6-a7B8_c9D0"; // by compid=
  https.get({ url: `${suitelet}${html}${joined}${template}${query}` });
});
