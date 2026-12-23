// An untagged client script that only re-exports an N/ module: its exports say it is one,
// and N/crypto/random is 2.1-only in server scripts alone.
/**
 * @NApiVersion 2.x
 */
export { randomUUID } from 'N/crypto/random';

export const pageInit = () => {};
