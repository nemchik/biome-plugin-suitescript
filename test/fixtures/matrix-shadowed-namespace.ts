// ES matrix (#346): the blocks of one namespace share what they export, so this `log` is
// the namespace's own, not the global.
/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */
import * as runtime from 'N/runtime';

namespace Local {
	export const log = { debug: (title: string) => title };
}
namespace Local {
	log.debug('loading');
}

export const onRequest = () => [Local, runtime];
