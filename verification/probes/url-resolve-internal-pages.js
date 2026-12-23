/**
 * Which hard-coded NetSuite page URLs can `N/url` and `N/file` replace?
 * `noHardcodedAccountUrls` tells the reader to build an `/app/...nl?id=` record
 * URL with `url.resolveRecord()`, a `scriptlet.nl` URL with
 * `url.resolveScript()`, and to read a `media.nl` URL from `file.url`. Whether
 * `resolveRecord` takes a script record (`scriptrecord.nl?id=`) or another setup
 * record is not documented, so each type is tried, on the runner's own Suitelet
 * and its deployment. A made-up type and a customer are the controls.
 *
 * A URL is reported as its path, its parameter names and whether `id` is the id
 * that was asked for; never the host, the account or an id. A refused type is
 * reported as `THROWS`. The record types whose page is only looked up (a role, a
 * workflow) get the Suitelet's id, since only the page matters.
 *
 * `@writes` because it saves one text file in the scratch folder with `N/file`,
 * which the host deletes. It declares SuiteScript (`ADMI_CUSTOMSCRIPT`) to read
 * the runner's own script ids.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @permission ADMI_CUSTOMSCRIPT VIEW
 * @rule noHardcodedAccountUrls
 */
define(["N/file", "N/query", "N/url"], (file, query, url) => ({
  run(_params, { scratch }) {
    const result = {};
    const clean = (text) =>
      String(text)
        .replace(/https?:\/\/[^\s/]+/g, "<host>")
        .split(scratch.prefix)
        .join("<prefix>")
        .replace(/\d{2,}/g, "<N>");
    const t = (key, fn) => {
      try {
        result[key] = fn();
      } catch (e) {
        result[key] = `THROWS: ${e?.name}: ${clean(e?.message)}`;
      }
    };
    /** A URL without its host, account and values. */
    const shape = (value, id) => {
      if (typeof value !== "string" || value === "") {
        return value === "" ? "an empty string" : `not text: ${typeof value}`;
      }
      const [path = "", search = ""] = value
        .replace(/^https?:\/\/[^/]+/, "")
        .split("?");
      const pairs = search
        .split("&")
        .filter(Boolean)
        .map((pair) => pair.split("="));
      const out = {
        host: /^https?:\/\//.test(value) ? "included" : "not included",
        parameters: pairs.map(([name]) => name).sort(),
        path: clean(path),
      };
      if (id !== undefined) {
        const given = pairs.find(([name]) => name === "id");
        out.id = !given
          ? "no id parameter"
          : given[1] === String(id)
            ? "the id asked for"
            : "another value";
      }
      return out;
    };

    // The runner's ids: customrecord_<runner id>_sc is its scratch record type.
    const runner = scratch.recordType
      .replace(/^customrecord_/, "")
      .replace(/_sc$/, "");
    const scriptId = `customscript_${runner}_sl`;
    const deploymentId = `customdeploy_${runner}_s0`;
    const idOf = (table, scriptid) =>
      query
        .runSuiteQL({
          params: [scriptid],
          query: `SELECT id FROM ${table} WHERE LOWER(scriptid) = ?`,
        })
        .asMappedResults()[0]?.id;
    const ids = {};
    for (const [name, table, scriptid] of [
      ["script", "script", scriptId],
      ["deployment", "scriptdeployment", deploymentId],
    ]) {
      t(`own ${name} found`, () => {
        ids[name] = idOf(table, scriptid);
        return ids[name] !== undefined && ids[name] !== null;
      });
    }
    const script = ids.script ?? 1;
    const resolve = (recordType, recordId) => () =>
      shape(url.resolveRecord({ recordId, recordType }), recordId);

    for (const type of [
      "script",
      "scriptrecord",
      "suitelet",
      "restlet",
      "clientscript",
      "usereventscript",
      "scheduledscript",
      "mapreducescript",
      "massupdatescript",
      "workflowactionscript",
      "portlet",
      "bundleinstallationscript",
      "role",
      "workflow",
      "savedsearch",
      "customrecordtype",
      "folder",
      "file",
    ]) {
      t(`resolveRecord: ${type}`, resolve(type, script));
    }
    t(
      "resolveRecord: scriptdeployment",
      resolve("scriptdeployment", ids.deployment ?? 1),
    );
    t("resolveRecord: customer (control)", resolve("customer", 1));
    t("resolveRecord: made-up type (control)", resolve("ssv_no_such_type", 1));
    t("resolveScript: Suitelet, internal URL", () =>
      shape(url.resolveScript({ deploymentId, scriptId })),
    );
    t("file.url of a saved file", () => {
      const id = file
        .create({
          contents: "probe",
          fileType: file.Type.PLAINTEXT,
          folder: scratch.folderId,
          name: `${scratch.prefix}url.txt`,
        })
        .save();
      return shape(file.load({ id }).url, id);
    });
    return result;
  },
}));
