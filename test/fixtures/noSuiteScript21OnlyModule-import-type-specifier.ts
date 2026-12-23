// verbatimModuleSyntax keeps `import { type X }` as `import {}`, which can still load the module (#272).
/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 */
import { type Document } from 'N/documentCapture';

export type Held = Document;
export const onRequest = () => 'ok';
