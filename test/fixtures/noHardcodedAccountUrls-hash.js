// Every hash and account id is invented. Each line with a comment has a hash that is
// reported, whole or in the last part of a URL built from parts.
define(["N/https"], (https) => {
  const id = 1;
  const account = "x";
  const image = "/core/media/media.nl?id=1&c=1234567&h=a1b2c3d4e5f6a7b8c9d0"; // whole
  const suitelet =
    "https://1234567.extforms.netsuite.com/app/site/hosting/scriptlet.nl?script=1&deploy=1&compid=1234567&h=a1b2c3d4e5f6a7b8c9d0"; // whole
  const html = '<img src="/core/media/media.nl?id=1&amp;c=1234567&amp;h=a1b2c3d4e5f6a7b8c9d0">'; // whole
  const joined = "/core/media/media.nl?id=" + id + "&h=a1b2c3d4e5f6a7b8c9d0"; // both parts
  const template = `/core/media/media.nl?id=${id}&c=${account}&h=Zx9_a1B2c3D4e5F6-g7H8`; // both parts
  const tail = "&c=1234567&h=a1b2c3d4e5f6a7b8c9d0"; // by the account id beside it
  const query = "?id=" + id + "&compid=" + account + "&h=a1b2c3d4e5f6a7b8c9d0"; // by compid=
  const nested = "media.nl?id=" + (id + ("&h=a1b2c3d4e5f6a7b8c9d0" + "&_xt=.pdf")); // by media.nl
  const custom = "https://shop.example.com" + "/core/media/media.nl?id=" + id + "&h=a1b2c3d4e5f6a7b8c9d0"; // both parts
  https.get({ url: `${custom}${image}${suitelet}${html}${joined}${template}${tail}${query}${nested}` });
});
