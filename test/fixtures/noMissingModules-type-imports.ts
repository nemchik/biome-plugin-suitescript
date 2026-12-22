// TypeScript: an import of types loads nothing, and a cast is still a use of the global.
import type { Hash } from 'N/crypto';
import type { LogOptions } from 'N/log';
import * as record from 'N/record';

export function run(options: LogOptions): Hash {
	log.debug(options);
	log.debug('t', record.Type.CUSTOMER);
	return (crypto as any).createHash({ algorithm: crypto!.HashAlg.SHA256 });
}
