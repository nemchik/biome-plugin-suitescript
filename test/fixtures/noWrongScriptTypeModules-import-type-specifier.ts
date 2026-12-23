// verbatimModuleSyntax keeps `import { type X }` as `import {}`, which can still load the module (#272).
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
import { type Form } from 'N/ui/serverWidget';

export type Held = Form;
export const pageInit = () => undefined;
