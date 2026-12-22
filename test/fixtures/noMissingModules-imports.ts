// TypeScript: namespace, named and default imports load the modules they name.
import * as crypto from 'N/crypto';
import log from 'N/log';
import { each } from 'N/util';

export function run(values: string[]): void {
	log.debug('t', crypto.createHash({ algorithm: crypto.HashAlg.SHA256 }));
	each(values, () => util.nanoTime());
}
