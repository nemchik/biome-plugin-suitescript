/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
define(["N/file", "N/https", "N/url"], (file, https, url) => {
  // Every account id, script id and record id below is a placeholder.
  const onRequest = (context) => {
    // Reported (6): an account domain, script and record paths, a media URL.
    const portal = "https://ACCOUNT_ID.app.netsuite.com/app/center/card.nl";
    const restlet = `https://ACCOUNT_ID-sb1.restlets.api.netsuite.com/x`;
    const suitelet =
      "/app/site/hosting/scriptlet.nl?script=customscript_example&deploy=1";
    const service = `/app/site/hosting/restlet.nl?script=${context.request.parameters.s}&deploy=1`;
    const order = "/app/accounting/transactions/salesord.nl?id=RECORD_ID";
    const image = "/core/media/media.nl?id=FILE_ID&c=ACCOUNT_ID&h=HASH";

    // Not reported: resolved at run time, or not an account URL.
    const resolved = url.resolveScript({
      deploymentId: "customdeploy_example",
      scriptId: "customscript_example",
    });
    const domain = url.resolveDomain({ hostType: url.HostType.APPLICATION });
    const fileUrl = file.load({ id: "SuiteScripts/example/logo.png" }).url;
    const help = "https://docs.oracle.com/en/cloud/saas/netsuite/";
    const external = https.get({ url: "https://api.example.com/v1" });

    context.response.write(
      JSON.stringify([
        portal,
        restlet,
        suitelet,
        service,
        order,
        image,
        resolved,
        domain,
        fileUrl,
        help,
        external.code,
      ]),
    );
  };

  return { onRequest };
});
