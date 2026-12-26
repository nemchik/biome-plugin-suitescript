// A library: nothing says that a tool loads it.
/**
 * @NApiVersion 2.1
 */
define(["N/llm", "N/sftp"], (llm, sftp) => ({ count: () => [llm, sftp].length }));
