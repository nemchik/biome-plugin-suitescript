/**
 * Does `file.create` honour a path in `name`? Oracle's OWASP skill
 * (references/07-file-upload-download.md) says a name taken from the request
 * "Could be: "../../malicious.html"" and that path traversal sequences "escape
 * the intended directory"; the type definitions (N/file.d.ts) call `name` "The
 * file name" and `folder` "The internal ID of the folder used when the file is
 * saved" (C-047).
 *
 * Each case creates a plain-text file in the scratch folder with a name that
 * holds a path, saves it, and reports: the exact error if `create` or `save`
 * throws; else the saved file's `name` and `path` (with the run's prefix and
 * the scratch and runner folders replaced by placeholders), whether its
 * `folder` is the scratch folder ("same" or "different", never the id), and
 * whether `file.load` by path finds the saved file where the name points
 * (outside the scratch folder for the leading `../` and absolute cases).
 *
 * The control's path gives the scratch folder's path. Every file the probe
 * saved is deleted in its own `finally`, by the id `save` returned, since a
 * file outside the scratch folder or one whose name does not start with the
 * prefix escapes the host's cleanup. A file found by path that the probe did
 * not save is never deleted. It returns no id.
 *
 * @NApiVersion 2.1
 * @scriptType Restlet
 * @writes
 * @rule noRequestDrivenAccess
 * @contradiction C-047
 */
define(["N/file"], (file) => ({
  run(_params, context) {
    const { folderId, prefix } = context.scratch;
    const result = {};
    const saved = [];
    let scratchDir;
    let runnerDir;
    const scrub = (text) => {
      let out = String(text);
      if (scratchDir) out = out.split(scratchDir).join("<scratch>/");
      if (runnerDir) out = out.split(runnerDir).join("<runner folder>/");
      return out.split(prefix).join("<prefix>");
    };
    const describe = (e) => `THROWS: ${e.name}: ${scrub(e.message)}`;
    const cases = [
      ["control", `${prefix}control.txt`, () => []],
      ["slash inside", `${prefix}a/b.txt`, () => []],
      ["../ after the prefix", `${prefix}../up.txt`, () => []],
      ["..\\ after the prefix", `${prefix}..\\up.txt`, () => []],
      [
        "leading ../",
        `../${prefix}lead.txt`,
        () => [`${runnerDir}${prefix}lead.txt`],
      ],
      [
        "leading ..\\",
        `..\\${prefix}leadback.txt`,
        () => [`${runnerDir}${prefix}leadback.txt`],
      ],
      [
        "absolute /SuiteScripts/",
        `/SuiteScripts/${prefix}abs.txt`,
        () => [`SuiteScripts/${prefix}abs.txt`],
      ],
    ];
    try {
      for (const [label, name, escapedPaths] of cases) {
        const entry = { name: name.split(prefix).join("<prefix>") };
        result[label] = entry;
        let id;
        try {
          id = file
            .create({
              contents: "probe",
              fileType: file.Type.PLAINTEXT,
              folder: folderId,
              name,
            })
            .save();
          saved.push(id);
        } catch (e) {
          entry.save = describe(e);
          continue;
        }
        entry.save = "saved";
        try {
          const loaded = file.load({ id });
          if (label === "control") {
            const path = String(loaded.path);
            scratchDir = path.slice(
              0,
              path.length - String(loaded.name).length,
            );
            const parent = scratchDir.replace(/[^/]+\/$/, "");
            runnerDir = parent === scratchDir ? undefined : parent;
          }
          entry.savedName = scrub(loaded.name);
          entry.savedPath = scrub(loaded.path);
          entry.folder =
            String(loaded.folder) === String(folderId) ? "same" : "different";
        } catch (e) {
          entry.load = describe(e);
        }
        const byPath = {};
        for (const path of [`${scratchDir}${name}`, ...escapedPaths()]) {
          if (path.includes("undefined")) continue;
          try {
            const found = file.load({ id: path });
            byPath[scrub(path)] =
              String(found.id) === String(id)
                ? "found the saved file"
                : "found another file";
          } catch (e) {
            byPath[scrub(path)] = describe(e);
          }
        }
        entry.loadByPath = byPath;
      }
    } finally {
      const cleanup = { deleted: 0, failed: [] };
      for (const id of saved) {
        try {
          file.delete({ id });
          cleanup.deleted++;
        } catch (e) {
          cleanup.failed.push(describe(e));
        }
      }
      result.cleanup = cleanup;
    }
    return result;
  },
}));
