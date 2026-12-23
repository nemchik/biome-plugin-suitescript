// Which side of NetSuite a script type runs on, and the N/ modules Oracle supports
// on one side only. From the "Supported Script Types" column of Oracle's SuiteScript
// module reference. What happens on the wrong side is only partly verified: see
// noWrongScriptTypeModules.ts.
// N/ui/message is not listed although the table marks it client-only. No agent
// skill requires it to be client-only: the SAFE guide's complete Suitelet sample
// (references/appendices/appendix-ncache-sample.md) loads it and passes
// message.Type to Form.addPageInitMessage. The type definitions accept a message
// there too (N/ui/serverWidget.d.ts). And Oracle's Form.addPageInitMessage page
// (Suitelets and user event beforeLoad) and FAQ sample build the message on the
// server. That only show() and hide() need a browser is unverified.
// Pure logic shared by the Biome rules.

export type ScriptSide = "client" | "server";

export const CLIENT_ONLY_MODULES = new Set([
  "N/currentRecord",
  "N/portlet",
  "N/ui/dialog",
]);

export const SERVER_ONLY_MODULES = new Set([
  "N/auth",
  "N/cache",
  "N/certificateControl",
  "N/compress",
  "N/config",
  "N/crypto",
  "N/crypto/certificate",
  "N/dataset",
  "N/documentCapture",
  "N/encode",
  "N/error",
  "N/file",
  "N/https/clientCertificate",
  "N/keyControl",
  "N/llm",
  "N/machineTranslation",
  "N/pgp",
  "N/piremoval",
  "N/plugin",
  "N/redirect",
  "N/render",
  "N/sftp",
  "N/task",
  "N/task/accounting/recognition",
  "N/ui/serverWidget",
  "N/workbook",
  "N/workflow",
]);

/** The side shared by every candidate script type, or undefined when unknown or mixed. */
export function sideOf(
  types: readonly { name: string }[],
): ScriptSide | undefined {
  if (types.length === 0) return undefined;
  const clients = types.filter((t) => t.name === "ClientScript").length;
  if (clients === types.length) return "client";
  return clients === 0 ? "server" : undefined;
}

/** A message when `module` is not supported in a script on `side`. */
export function misplacedModule(
  side: ScriptSide,
  module: string,
): string | undefined {
  if (side === "server" && CLIENT_ONLY_MODULES.has(module))
    return `${module} is only supported in client scripts.`;
  if (side === "client" && SERVER_ONLY_MODULES.has(module))
    return `${module} is only available in server scripts.`;
  return undefined;
}

// Not N/http or N/https, which the SAFE guide lists too: both load in a custom tool (C-053,
// docs/verification/results/custom-tool-modules.md).
const CUSTOM_TOOL_UNSUPPORTED = new Set(["N/llm", "N/sftp"]);

/** A message when a single script type does not support `module` at all. */
export function unsupportedModule(
  scriptType: string,
  module: string,
): string | undefined {
  if (scriptType === "CustomTool" && CUSTOM_TOOL_UNSUPPORTED.has(module))
    return `${module} is not supported in custom tool scripts.`;
  if (scriptType === "BundleInstallationScript" && !/^N(\/|$)/.test(module))
    return "Custom modules are not supported in bundle installation scripts.";
  return undefined;
}
