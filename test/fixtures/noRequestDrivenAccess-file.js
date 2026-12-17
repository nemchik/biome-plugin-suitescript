/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 */
define(["N/file", "N/runtime"], (file, runtime) => {
  // Reported: the folder and the name from the request body (references/07's BAD
  // "User-controlled folder ID" and "Using user-supplied filename directly").
  const post = (body) => {
    const created = file.create({
      name: body.name,
      fileType: file.Type.PLAINTEXT,
      contents: body.contents,
      folder: body.folderId,
    });
    return created.save();
  };
  // Not reported: a constant folder, a sanitised name and a folder from a script
  // parameter (references/07's GOOD sample); a server-generated id.
  const put = (body) => {
    const safeName = String(body.name).replace(/[^a-zA-Z0-9._-]/g, "_");
    const folder = runtime
      .getCurrentScript()
      .getParameter({ name: "custscript_upload_folder_id" });
    const saved = file
      .create({
        name: safeName,
        fileType: file.Type.PLAINTEXT,
        contents: body.contents,
        folder: Number.parseInt(folder, 10),
      })
      .save();
    file.create({ name: "log.txt", fileType: file.Type.PLAINTEXT, contents: "x", folder: 123 });
    file.delete({ id: saved });
    return saved;
  };
  return {
    post,
    put,
    // Reported: a file deleted by an id from the request.
    delete: (requestParams) => {
      file.delete({ id: requestParams.fileId });
      return "deleted";
    },
  };
});
