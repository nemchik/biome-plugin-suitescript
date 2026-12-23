/**
 * @NApiVersion 2.1
 * @NScriptType ScheduledScript
 */
define(["N/file"], (file) => {
  const execute = () => {
    // Reported: a quoted key is the same key.
    file.create({ name: "a.txt", fileType: file.Type.PLAINTEXT, contents: "a", "isOnline": true });
    // Not reported: a variable, not a file's property.
    let isOnline = false;
    isOnline = true;
    return isOnline;
  };
  return { execute };
});
