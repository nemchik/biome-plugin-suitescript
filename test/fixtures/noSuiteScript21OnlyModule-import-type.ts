// A top-level `import type` is erased by every compiler setting, so it loads nothing (#272).
/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 */
import type * as llm from 'N/llm';
import type pgp from 'N/pgp';
import type { Document } from 'N/documentCapture';

export type Held = typeof llm | typeof pgp | Document;
export const onRequest = () => 'ok';
