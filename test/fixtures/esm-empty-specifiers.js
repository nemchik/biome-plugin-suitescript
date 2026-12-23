// #290: tsc 5.9.3 drops an import or re-export with empty braces, swc 1.16.31 keeps it,
// so neither `minimal` rule counts one as a dependency of the build.
/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 */
import {} from 'N/pgp';
import {} from 'N/bogus';
export {} from 'N/llm';
export {} from 'N/types';

export const onRequest = () => 'ok';
