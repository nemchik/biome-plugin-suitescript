# `file.create` with a path in `name`

- **NetSuite version:** 2026.2
- **Account type:** sandbox
- **Date:** 2026-12-17
- **Method:** deployed RESTlet (the suitescript-verify runner)
- **Script type:** RESTlet
- **Probe:** [verification/probes/file-create-name-traversal.js](../../../verification/probes/file-create-name-traversal.js)
- **Contradictions settled:** C-047
- **Issue:** [#192](https://github.com/nemchik/biome-plugin-suitescript/issues/192)

## Test

```js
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
                        String(loaded.folder) === String(folderId)
                            ? "same"
                            : "different";
                } catch (e) {
                    entry.load = describe(e);
                }
                const byPath = {};
                for (const path of [
                    `${scratchDir}${name}`,
                    ...escapedPaths(),
                ]) {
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
```

## Results

```json
{
    "../ after the prefix": {
        "folder": "same",
        "loadByPath": {
            "<scratch>/<prefix>../up.txt": "THROWS: RCRD_DSNT_EXIST: That record does not exist. path: <scratch>/<prefix>../up.txt"
        },
        "name": "<prefix>../up.txt",
        "save": "saved",
        "savedName": "<prefix>../up.txt",
        "savedPath": "<scratch>/<prefix>../up.txt"
    },
    "..\\ after the prefix": {
        "folder": "same",
        "loadByPath": {
            "<scratch>/<prefix>..\\up.txt": "found the saved file"
        },
        "name": "<prefix>..\\up.txt",
        "save": "saved",
        "savedName": "<prefix>..\\up.txt",
        "savedPath": "<scratch>/<prefix>..\\up.txt"
    },
    "absolute /SuiteScripts/": {
        "folder": "same",
        "loadByPath": {
            "<scratch>//SuiteScripts/<prefix>abs.txt": "THROWS: RCRD_DSNT_EXIST: That record does not exist. path: <scratch>//SuiteScripts/<prefix>abs.txt",
            "SuiteScripts/<prefix>abs.txt": "THROWS: RCRD_DSNT_EXIST: That record does not exist. path: SuiteScripts/<prefix>abs.txt"
        },
        "name": "/SuiteScripts/<prefix>abs.txt",
        "save": "saved",
        "savedName": "/SuiteScripts/<prefix>abs.txt",
        "savedPath": "<scratch>//SuiteScripts/<prefix>abs.txt"
    },
    "cleanup": {
        "deleted": 7,
        "failed": []
    },
    "control": {
        "folder": "same",
        "loadByPath": {
            "<scratch>/<prefix>control.txt": "found the saved file"
        },
        "name": "<prefix>control.txt",
        "save": "saved",
        "savedName": "<prefix>control.txt",
        "savedPath": "<scratch>/<prefix>control.txt"
    },
    "leading ../": {
        "folder": "same",
        "loadByPath": {
            "<runner folder>/<prefix>lead.txt": "THROWS: RCRD_DSNT_EXIST: That record does not exist. path: <runner folder>/<prefix>lead.txt",
            "<scratch>/../<prefix>lead.txt": "THROWS: RCRD_DSNT_EXIST: That record does not exist. path: <scratch>/../<prefix>lead.txt"
        },
        "name": "../<prefix>lead.txt",
        "save": "saved",
        "savedName": "../<prefix>lead.txt",
        "savedPath": "<scratch>/../<prefix>lead.txt"
    },
    "leading ..\\": {
        "folder": "same",
        "loadByPath": {
            "<runner folder>/<prefix>leadback.txt": "THROWS: RCRD_DSNT_EXIST: That record does not exist. path: <runner folder>/<prefix>leadback.txt",
            "<scratch>/..\\<prefix>leadback.txt": "found the saved file"
        },
        "name": "..\\<prefix>leadback.txt",
        "save": "saved",
        "savedName": "..\\<prefix>leadback.txt",
        "savedPath": "<scratch>/..\\<prefix>leadback.txt"
    },
    "slash inside": {
        "folder": "same",
        "loadByPath": {
            "<scratch>/<prefix>a/b.txt": "THROWS: RCRD_DSNT_EXIST: That record does not exist. path: <scratch>/<prefix>a/b.txt"
        },
        "name": "<prefix>a/b.txt",
        "save": "saved",
        "savedName": "<prefix>a/b.txt",
        "savedPath": "<scratch>/<prefix>a/b.txt"
    }
}
```

Usage (governance units remaining before and after the run; information only, never part of the expected output):

```json
{
    "RESTlet": {
        "after": 4990,
        "before": 5000
    },
    "RESTlet host": {
        "after": 4510,
        "before": 4960
    },
    "Suitelet": {
        "after": 990,
        "before": 1000
    }
}
```

## Explanation

`file.create`'s `name` cannot choose the folder. Every one of the seven names saved without an error, and every saved file's `folder` is the scratch folder the probe passed: the control, a `/` inside the name, `../` and `..\` after the prefix, a leading `../` and `..\`, and an absolute `/SuiteScripts/...` name. The platform kept each name literally: `savedName` equals the name given, slashes and dots included, and `savedPath` is the scratch folder's path followed by that name (`<scratch>//SuiteScripts/...` for the absolute one). Nothing was saved where the name points: `file.load` by the would-be traversed path (the runner folder for the leading `../` and `..\` names, `SuiteScripts/` for the absolute one) threw `RCRD_DSNT_EXIST` each time, and no other file was found there.

A side effect of keeping the name literally: a file whose name contains `/` cannot be loaded by its own path. `file.load({ id: path })` threw `RCRD_DSNT_EXIST` for the saved path of every name with a `/` (`a/b.txt`, both `../` names and the absolute one), because the path lookup reads the `/` as a folder separator. Names with `\` (and no `/`) were found by path, so `\` is an ordinary character in both the name and the lookup. All seven files were loaded by the id `save` returned and deleted by it (`deleted: 7`, none failed).

So the type definitions are right about the platform (C-047): `name` is "The file name" and `folder` decides where the file is saved. The OWASP skill's claim that `../../malicious.html` in a name escapes the intended directory does not hold for `file.create` on NetSuite 2026.2. Its advice to sanitise a request-driven name still stands on its own grounds: the caller still picks the name, so it can collide with or impersonate another file in that folder, carry a misleading extension, or hold `/` and so become unreachable by path, and a `name` is only one place a request value can reach a path (the skill's BAD sample concatenates it into a `file.load` path, which this probe does not test).

## Decision

C-047 is verified: a path in `file.create`'s `name` does not move the file; `folder` alone decides where it is saved. `noRequestDrivenAccess` keeps reporting a request-driven `name` and keeps its message as it is: it quotes the skill's warning and its advice (sanitise, make unique) and claims nothing about where such a name puts the file, so no wording depends on the result. The rule's source comment cites this page, and so does the rule's page.
