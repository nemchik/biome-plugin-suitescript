// A top-level `import type` is erased by every compiler setting, so it loads nothing (#272).
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 */
import type * as sw from 'N/ui/serverWidget';
import type { Form } from 'N/ui/serverWidget';

export type Held = typeof sw | Form;
export const pageInit = () => undefined;
